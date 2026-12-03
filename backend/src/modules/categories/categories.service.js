const mongoose = require("mongoose");
const Category = require("../../models/Category.model");
const Course = require("../../models/Course.model");
const ApiError = require("../../utils/apiError");
const { CATEGORY_STATUS, COURSE_STATUS } = require("../../config/constants.config");
const { slugify } = require("../../utils/slug");
const { formatPaginationMeta } = require("../../utils/pagination");

/**
 * Public: List active categories with published course counts
 */
async function getActiveCategories({ search = "", page = 1, limit = 50 } = {}) {
  const query = { status: CATEGORY_STATUS.ACTIVE };

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = [
      { name: { $regex: escaped, $options: "i" } },
      { description: { $regex: escaped, $options: "i" } },
    ];
  }

  const skip = (page - 1) * limit;
  const [categories, total] = await Promise.all([
    Category.find(query).sort({ order: 1, name: 1 }).skip(skip).limit(limit),
    Category.countDocuments(query),
  ]);

  // Aggregate course counts for active categories (exclude expired courses)
  const now = new Date();
  const categoryIds = categories.map((c) => c._id);
  const courseCounts = await Course.aggregate([
    {
      $match: {
        category: { $in: categoryIds },
        status: COURSE_STATUS.PUBLISHED,
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
      },
    },
    {
      $group: {
        _id: "$category",
        count: { $sum: 1 },
      },
    },
  ]);

  const countMap = new Map();
  courseCounts.forEach((c) => countMap.set(c._id.toString(), c.count));

  const items = categories.map((cat) => {
    const obj = cat.toJSON();
    obj.courseCount = countMap.get(cat._id.toString()) || 0;
    return obj;
  });

  return {
    items,
    pagination: formatPaginationMeta(total, page, limit),
  };
}

/**
 * Public: Get single category by slug or ID
 */
async function getCategoryBySlug(slugOrId, isAdmin = false) {
  const isObjectId = mongoose.Types.ObjectId.isValid(slugOrId);
  const query = isObjectId
    ? { $or: [{ _id: slugOrId }, { slug: slugOrId.toLowerCase() }] }
    : { slug: slugOrId.toLowerCase() };

  if (!isAdmin) {
    query.status = CATEGORY_STATUS.ACTIVE;
  }

  const category = await Category.findOne(query);
  if (!category) {
    throw ApiError.notFound("Category not found or inactive.");
  }

  const courseCount = await Course.countDocuments({
    category: category._id,
    status: COURSE_STATUS.PUBLISHED,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
  });

  const result = category.toJSON();
  result.courseCount = courseCount;
  return result;
}

/**
 * Admin: List all categories (active & inactive)
 */
async function getAllCategoriesAdmin({ search = "", status = "", page = 1, limit = 20 } = {}) {
  const query = {};

  if (status) {
    query.status = status;
  }

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = [
      { name: { $regex: escaped, $options: "i" } },
      { description: { $regex: escaped, $options: "i" } },
      { slug: { $regex: escaped, $options: "i" } },
    ];
  }

  const skip = (page - 1) * limit;
  const [categories, total] = await Promise.all([
    Category.find(query).sort({ order: 1, createdAt: -1 }).skip(skip).limit(limit),
    Category.countDocuments(query),
  ]);

  const categoryIds = categories.map((c) => c._id);
  const courseCounts = await Course.aggregate([
    { $match: { category: { $in: categoryIds } } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);

  const countMap = new Map();
  courseCounts.forEach((c) => countMap.set(c._id.toString(), c.count));

  const items = categories.map((cat) => {
    const obj = cat.toJSON();
    obj.courseCount = countMap.get(cat._id.toString()) || 0;
    return obj;
  });

  return {
    items,
    pagination: formatPaginationMeta(total, page, limit),
  };
}

/**
 * Admin: Create a new category
 */
async function createCategory(adminUser, data) {
  const name = data.name.trim();
  const slug = data.slug ? slugify(data.slug) : slugify(name);

  // Check unique constraints
  const existing = await Category.findOne({
    $or: [{ name: new RegExp(`^${name}$`, "i") }, { slug }],
  });

  if (existing) {
    if (existing.slug === slug) {
      throw ApiError.conflict(`A category with slug '${slug}' already exists.`);
    }
    throw ApiError.conflict(`A category named '${name}' already exists.`);
  }

  const category = await Category.create({
    name,
    slug,
    description: data.description || "",
    longDescription: data.longDescription || "",
    iconName: data.iconName || "Code2",
    image: data.image || "",
    status: data.status || CATEGORY_STATUS.ACTIVE,
    order: data.order !== undefined ? Number(data.order) : 0,
    featuredTopics: Array.isArray(data.featuredTopics) ? data.featuredTopics : [],
    createdBy: adminUser._id,
  });

  return category.toJSON();
}

/**
 * Admin: Update category
 */
async function updateCategory(id, data) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid category ID format: '${id}'.`);
  }

  const category = await Category.findById(id);
  if (!category) {
    throw ApiError.notFound(`Category with ID '${id}' not found.`);
  }

  if (data.name && data.name.trim() !== category.name) {
    const name = data.name.trim();
    const existing = await Category.findOne({
      _id: { $ne: category._id },
      name: new RegExp(`^${name}$`, "i"),
    });
    if (existing) {
      throw ApiError.conflict(`A category named '${name}' already exists.`);
    }
    category.name = name;
  }

  if (data.slug) {
    const slug = slugify(data.slug);
    if (slug !== category.slug) {
      const existingSlug = await Category.findOne({
        _id: { $ne: category._id },
        slug,
      });
      if (existingSlug) {
        throw ApiError.conflict(`A category with slug '${slug}' already exists.`);
      }
      category.slug = slug;
    }
  }

  if (data.description !== undefined) category.description = data.description;
  if (data.longDescription !== undefined) category.longDescription = data.longDescription;
  if (data.iconName !== undefined) category.iconName = data.iconName;
  if (data.image !== undefined) category.image = data.image;
  if (data.status !== undefined) category.status = data.status;
  if (data.order !== undefined) category.order = Number(data.order);
  if (Array.isArray(data.featuredTopics)) category.featuredTopics = data.featuredTopics;

  await category.save();
  return category.toJSON();
}

/**
 * Admin: Delete category
 */
async function deleteCategory(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid category ID format: '${id}'.`);
  }

  const category = await Category.findById(id);
  if (!category) {
    throw ApiError.notFound(`Category with ID '${id}' not found.`);
  }

  // Prevent deletion if courses are attached
  const assignedCoursesCount = await Course.countDocuments({ category: category._id });
  if (assignedCoursesCount > 0) {
    throw ApiError.badRequest(
      `Cannot delete category '${category.name}' because ${assignedCoursesCount} course(s) are assigned to it. Please reassign or delete the courses first.`
    );
  }

  await Category.findByIdAndDelete(id);
  return { message: `Category '${category.name}' deleted successfully.` };
}

module.exports = {
  getActiveCategories,
  getCategoryBySlug,
  getAllCategoriesAdmin,
  createCategory,
  updateCategory,
  deleteCategory,
};
