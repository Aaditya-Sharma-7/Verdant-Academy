const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateSubmitApplication(data = {}) {
  const errors = [];
  const fullName = typeof data.fullName === "string" ? data.fullName.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim() : "";
  const phone = typeof data.phone === "string" ? data.phone.trim() : "";
  const professionalTitle = typeof data.professionalTitle === "string" ? data.professionalTitle.trim() : "";
  const experience = typeof data.experience === "string" ? data.experience.trim() : "";
  const shortBio = typeof data.shortBio === "string" ? data.shortBio.trim() : "";
  const whyTeach = typeof data.whyTeach === "string" ? data.whyTeach.trim() : "";

  if (!fullName || fullName.length < 2) {
    errors.push("Full name must be at least 2 characters.");
  }
  if (fullName.length > 100) {
    errors.push("Full name cannot exceed 100 characters.");
  }

  if (!email || !emailRegex.test(email)) {
    errors.push("Please provide a valid email address.");
  }

  if (!phone || phone.length < 7) {
    errors.push("Please provide a valid contact phone number.");
  }

  if (!professionalTitle || professionalTitle.length < 3) {
    errors.push("Professional title must be at least 3 characters.");
  }

  if (!experience || experience.length < 2) {
    errors.push("Experience details must be at least 2 characters.");
  }

  if (!data.skills || (Array.isArray(data.skills) && data.skills.length === 0) || (typeof data.skills === "string" && !data.skills.trim())) {
    errors.push("Please list at least one skill or topic you teach.");
  }

  if (!shortBio || shortBio.length < 20) {
    errors.push("Short biography must be at least 20 characters.");
  }

  if (!whyTeach || whyTeach.length < 20) {
    errors.push("Why you want to teach must be at least 20 characters.");
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateReviewApplication(data = {}) {
  const errors = [];
  const note = typeof data.note === "string" ? data.note.trim() : "";

  if (note && note.length > 1000) {
    errors.push("Review note cannot exceed 1000 characters.");
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateApproveApplication(data = {}) {
  const errors = [];
  const note = typeof data.note === "string" ? data.note.trim() : "";
  const password = typeof data.password === "string" ? data.password : "";
  const confirmPassword =
    typeof data.confirmPassword === "string" ? data.confirmPassword : "";

  if (!password) {
    errors.push("Password is required to approve instructor application.");
  } else if (password.length < 8) {
    errors.push("Password must be at least 8 characters long.");
  } else if (password.length > 128) {
    errors.push("Password cannot exceed 128 characters.");
  }

  if (confirmPassword && confirmPassword !== password) {
    errors.push("Passwords do not match.");
  }

  if (note && note.length > 1000) {
    errors.push("Review note cannot exceed 1000 characters.");
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

module.exports = {
  validateSubmitApplication,
  validateReviewApplication,
  validateApproveApplication,
};

