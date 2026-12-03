**\# SOFTWARE REQUIREMENTS SPECIFICATION (SRS)**

**\# ONLINE COURSE SELLING PLATFORM**

**\*\*Project Type:\*\*** Online Learning / Course Selling Platform  

**\*\*Development:\*\*** Frontend Only  

**\*\*Framework:\*\*** Next.js  

**\*\*Language:\*\*** TypeScript  

**\*\*Styling:\*\*** Tailwind CSS  

**\*\*Component Library:\*\*** Shadcn UI  

**\*\*Icons:\*\*** Lucide React  

**\*\*Target IDE:\*\*** Google Antigravity  

---

**\# 1. PROJECT OVERVIEW**

Build a modern, premium, professional, and fully responsive online
course-selling platform.

The platform will allow visitors to explore courses without creating an
account. Users can register as students, purchase courses through a
simulated checkout experience, and access their learning dashboard.

Instructors will have their own dashboard to create courses, manage
students, and view analytics.

Administrators will have a separate dashboard to manage the entire
platform.

The platform should provide a smooth, simple, and professional user
experience.

**\## Main User Roles**

1\. Guest -- Visitors who have not logged in.

2\. Student -- Users who purchase and learn courses.

3\. Instructor -- Users who create and manage courses.

4\. Admin -- Users who manage the complete platform.

**\## Important Development Rule**

This project is FRONTEND ONLY.

Do not develop:

\- Backend APIs.

\- Database connections.

\- Real authentication.

\- Real payment gateway.

\- Real email verification.

\- Real file uploads to a server.

Use realistic mock data and frontend interactions.

All features should look and behave like a real application wherever
possible.

---

**\# 2. TECHNOLOGY STACK**

Use the following technologies:

\| Technology \| Purpose \|

\|---\|---\|

\| Next.js \| Frontend framework \|

\| React \| UI components \|

\| TypeScript \| Type safety \|

\| Tailwind CSS \| Styling \|

\| Shadcn UI \| UI components \|

\| Lucide React \| Icons \|

\| React Hook Form \| Form handling \|

\| Zod \| Form validation \|

\| Recharts \| Dashboard charts \|

\| Sonner \| Toast notifications \|

\| Zustand or Context API \| Global state \|

\| LocalStorage \| Demo state persistence \|

Use Next.js App Router.

Use Server Components by default.

Use Client Components only where interactivity is required.

Use Next.js Link for internal navigation.

Do not use unnecessary libraries.

---

**\# 3. DESIGN SYSTEM -- NATURAL NEUTRAL THEME**

This is one of the most important requirements.

The entire website must follow a natural, minimal, elegant, and
professional design language.

The design should feel premium, calm, clean, and modern.

**\## 3.1 Color Philosophy**

Use colors inspired by:

\- White clouds.

\- Natural stones.

\- Cool gray landscapes.

\- Charcoal and graphite.

\- Natural sage green leaves.

\- Soft green landscapes.

The interface must maintain a neutral appearance with subtle natural
green accents.

**\## 3.2 Strict Color Restrictions**

NEVER USE:

\- Blue.

\- Deep navy.

\- Natural blue.

\- Sky blue.

\- Ocean blue.

\- Light blue.

\- Dark blue.

\- Indigo.

\- Cyan.

\- Teal.

\- Orange.

\- Yellow.

\- Peach.

\- Golden colors.

\- Warm beige.

\- Warm brown.

\- Blue gradients.

\- Warm-colored gradients.

No blue-based colors should appear anywhere in the project.

This restriction applies to:

\- Buttons.

\- Links.

\- Icons.

\- Badges.

\- Backgrounds.

\- Borders.

\- Charts.

\- Graphs.

\- Hover states.

\- Focus states.

\- Gradients.

\- Loading indicators.

\- Active navigation elements.

**\## 3.3 Primary Color Palette**

Use these exact colors consistently.

\| Element \| Color \|

\|---\|---\|

\| Primary \| #374151 \|

\| Secondary \| #6B7280 \|

\| Accent \| #6B8F71 \|

\| Background \| #FFFFFF \|

\| Secondary Background \| #F9FAF9 \|

\| Card Background \| #FFFFFF \|

\| Border \| #E5E7EB \|

\| Primary Text \| #1F2937 \|

\| Secondary Text \| #6B7280 \|

\| Success \| #16A34A \|

\| Error \| #DC2626 \|

\| Warning \| #CA8A04 \|

**\## 3.4 Color Usage**

\- Use white for the main page background.

\- Use light gray for secondary sections.

\- Use charcoal gray for headings.

\- Use sage green for primary buttons.

\- Use sage green for active states.

\- Use soft green for selected cards and highlights.

\- Use natural green for success indicators.

\- Use gray for secondary buttons and borders.

**\## 3.5 Typography**

Use a modern, clean font.

Recommended:

\- Inter.

\- Geist.

\- Geist Sans.

Typography guidelines:

\- Large, bold headings.

\- Clear section titles.

\- Comfortable paragraph spacing.

\- Readable body text.

\- Consistent font weights.

\- Proper line heights.

**\## 3.6 Border Radius**

Use consistent rounded corners.

\- Small elements: 6px.

\- Buttons: 8px.

\- Input fields: 8px.

\- Cards: 12px.

\- Large sections: 16px.

Avoid excessive rounded or pill-shaped designs.

**\## 3.7 Shadows**

Use subtle shadows.

Avoid heavy shadows.

Cards should have:

\- Light border.

\- Very subtle shadow.

\- Clean white background.

\- Smooth hover transitions.

**\## 3.8 Global UI Rules**

1\. Maintain consistent spacing.

2\. Use a clean grid system.

3\. Avoid unnecessary decorative elements.

4\. Keep pages visually balanced.

5\. Maintain proper contrast.

6\. Use consistent button sizes.

7\. Use consistent icon sizes.

8\. Maintain consistent card layouts.

9\. Avoid overcrowded sections.

10\. Use subtle animations only.

---

**\# 4. WEBSITE LAYOUT**

The platform must have two major layout types.

**\## 4.1 Public Website Layout**

Used for visitors and public pages.

Components:

\- Public Navbar.

\- Main Content.

\- Public Footer.

Navbar should remain consistent across all public pages.

**\## 4.2 Dashboard Layout**

Used for Student, Instructor, and Admin.

Components:

\- Sidebar.

\- Top Navbar.

\- Main Dashboard Content.

\- Profile Dropdown.

\- Notification Dropdown.

Dashboard layouts should be separate for each role.

Do not mix the three dashboards.

---

**\# 5. PUBLIC WEBSITE -- GUEST ACCESS**

IMPORTANT:

The public website must be accessible without login.

Visitors should be able to:

\- Open the homepage.

\- Explore courses.

\- Search courses.

\- Filter courses.

\- View course details.

\- Explore categories.

\- View instructor profiles.

\- Read reviews.

\- View pricing.

\- Read FAQ.

\- Contact the platform.

\- Navigate to login and registration.

Do not redirect visitors to login when they visit public pages.

**\## 5.1 Homepage \`/\`**

Create a premium landing page.

**\### Section 1: Navbar**

Left:

\- Platform Logo.

\- Platform Name.

Center:

\- Home.

\- Courses.

\- Categories.

\- Instructors.

\- About.

\- Contact.

Right:

\- Search Icon.

\- Login.

\- Get Started button.

Requirements:

\- Sticky navbar.

\- White background.

\- Subtle bottom border.

\- Responsive mobile menu.

\- Active navigation state.

\- Smooth navigation.

**\### Section 2: Hero Section**

Create a visually attractive hero section.

Content:

Small Badge:

"Learn New Skills. Build Your Future."

Main Heading:

"Learn Skills That Move Your Career Forward."

Description:

"Explore expert-led courses, develop practical skills, and take the next
step in your professional journey."

Buttons:

\- Explore Courses.

\- Become an Instructor.

Hero Visual:

\- Professional learning illustration or image.

\- Floating course cards.

\- Small rating indicator.

\- Student count indicator.

Use neutral backgrounds and natural sage green highlights.

**\### Section 3: Platform Statistics**

Display:

\- 10,000+ Students.

\- 500+ Courses.

\- 100+ Expert Instructors.

\- 50+ Learning Categories.

Use clean statistic cards.

**\### Section 4: Popular Categories**

Display category cards.

Example:

\- Web Development.

\- Programming.

\- UI/UX Design.

\- Data Science.

\- Digital Marketing.

\- Business.

\- Photography.

\- Personal Development.

Each card should contain:

\- Icon.

\- Category Name.

\- Number of Courses.

\- Explore link.

**\### Section 5: Featured Courses**

Display featured courses.

Each course card must contain:

\- Course Thumbnail.

\- Course Title.

\- Instructor Name.

\- Instructor Image.

\- Rating.

\- Number of Reviews.

\- Course Duration.

\- Total Lessons.

\- Beginner / Intermediate / Advanced Badge.

\- Current Price.

\- Original Price.

\- Discount Badge.

\- Wishlist Button.

Buttons:

\- View Course.

\- Add to Wishlist.

Display at least 4 courses.

Add View All Courses button.

**\### Section 6: Why Choose Us**

Display 4 benefits:

1\. Expert Instructors.

2\. Practical Learning.

3\. Lifetime Access.

4\. Flexible Learning.

Each benefit should have an icon, heading, and description.

**\### Section 7: How It Works**

Show a simple 3-step process:

1\. Explore Courses.

2\. Enroll in Your Course.

3\. Learn and Grow.

Use a clean visual layout.

**\### Section 8: Top Instructors**

Display instructor cards containing:

\- Profile Image.

\- Instructor Name.

\- Professional Title.

\- Short Description.

\- Number of Courses.

\- Student Count.

\- Rating.

\- View Profile Button.

**\### Section 9: Testimonials**

Display student reviews.

Each testimonial should contain:

\- Student Image.

\- Student Name.

\- Course Name.

\- Rating.

\- Review Text.

Use a clean carousel or grid.

**\### Section 10: Call To Action**

Heading:

"Start Learning Something New Today."

Description:

"Join a community of learners and start building your future."

Buttons:

\- Explore Courses.

\- Create Free Account.

**\### Section 11: Footer**

Footer must contain:

Column 1:

\- Logo.

\- Platform Description.

\- Social Media Icons.

Column 2: Quick Links

\- Home.

\- Courses.

\- Categories.

\- About.

\- Contact.

Column 3: Support

\- Help Center.

\- FAQ.

\- Privacy Policy.

\- Terms and Conditions.

\- Refund Policy.

Column 4: Contact

\- Email.

\- Phone.

\- Address.

Bottom:

\- Copyright.

\- All Rights Reserved.

---

**\# 6. COURSES SECTION**

**\## 6.1 All Courses \`/courses\`**

Create a complete course listing page.

**\### Page Header**

Heading:

"Explore Our Courses"

Description:

"Discover courses designed to help you learn, grow, and achieve your
goals."

**\### Search Bar**

Features:

\- Search by course name.

\- Search by instructor.

\- Search by keyword.

\- Clear search option.

**\### Sidebar Filters**

Category:

\- Web Development.

\- Programming.

\- UI/UX.

\- Business.

\- Marketing.

\- Data Science.

Level:

\- Beginner.

\- Intermediate.

\- Advanced.

Price:

\- Free.

\- Paid.

Rating:

\- 4.5+.

\- 4.0+.

\- 3.5+.

Duration:

\- 0--3 Hours.

\- 3--6 Hours.

\- 6--12 Hours.

\- 12+ Hours.

Other:

\- Featured Courses.

\- Best Selling.

\- New Courses.

**\### Sorting**

Options:

\- Most Popular.

\- Highest Rated.

\- Newest.

\- Price: Low to High.

\- Price: High to Low.

**\### Course Grid**

Display:

\- 3 columns on desktop.

\- 2 columns on tablet.

\- 1 column on mobile.

Include pagination or Load More.

All filters and sorting must work with mock data.

**\## 6.2 Course Details \`/courses/\[slug\]\`**

Create a complete course details page.

**\### Course Hero**

Display:

\- Course Title.

\- Course Subtitle.

\- Description.

\- Instructor Name.

\- Instructor Image.

\- Rating.

\- Reviews.

\- Students Enrolled.

\- Last Updated.

\- Course Level.

\- Course Language.

**\### Course Preview**

Display:

\- Course Thumbnail.

\- Play Preview Button.

\- Preview Modal.

Video can be simulated using a demo video or placeholder.

**\### Course Purchase Card**

Display:

\- Current Price.

\- Original Price.

\- Discount.

\- Add to Cart.

\- Buy Now.

\- Add to Wishlist.

Include:

\- Lifetime Access.

\- Certificate of Completion.

\- Downloadable Resources.

\- Mobile and Desktop Access.

**\### Course Content**

Create expandable curriculum sections.

Each section should display:

\- Section Title.

\- Number of Lessons.

\- Total Duration.

Each lesson should display:

\- Lesson Title.

\- Lesson Duration.

\- Free Preview Badge where applicable.

**\### What You Will Learn**

Display learning outcomes using checklist items.

**\### Requirements**

Display prerequisites.

**\### Course Description**

Detailed course information.

**\### Instructor Information**

Instructor profile card.

**\### Student Reviews**

Display:

\- Overall Rating.

\- Rating Breakdown.

\- Student Reviews.

\- Review Date.

**\### Related Courses**

Display similar courses.

---

**\# 7. CATEGORY PAGES**

Route:

\`/categories/\[slug\]\`

Each category page should display:

\- Category Name.

\- Category Description.

\- Category Image or Illustration.

\- Total Courses.

\- Search Bar.

\- Filters.

\- Sorting.

\- Course Grid.

All category pages should use the same design system.

---

**\# 8. INSTRUCTORS SECTION**

**\## 8.1 Instructor Listing \`/instructors\`**

Display all instructors.

Each card:

\- Profile Image.

\- Name.

\- Professional Title.

\- Short Bio.

\- Rating.

\- Number of Courses.

\- Number of Students.

\- View Profile Button.

Add search and filters.

**\## 8.2 Instructor Profile \`/instructors/\[slug\]\`**

Display:

\- Profile Cover.

\- Profile Image.

\- Instructor Name.

\- Professional Title.

\- Biography.

\- Skills.

\- Experience.

\- Rating.

\- Total Students.

\- Total Courses.

\- Social Links.

Below:

\- Instructor Courses.

\- Student Reviews.

---

**\# 9. ABOUT PAGE \`/about\`**

Sections:

1\. About Hero.

2\. Our Story.

3\. Our Mission.

4\. Our Vision.

5\. Platform Statistics.

6\. Why Choose Us.

7\. Our Values.

8\. Team Members.

9\. Call To Action.

Keep the layout clean and professional.

---

**\# 10. CONTACT PAGE \`/contact\`**

Display:

\- Contact Hero.

\- Email Information.

\- Phone Information.

\- Office Address.

\- Contact Form.

\- Frequently Asked Questions.

Contact Form Fields:

\- Full Name.

\- Email.

\- Subject.

\- Message.

Validation:

\- Required fields.

\- Valid email.

\- Minimum message length.

On submission:

\- Show success toast.

\- Reset form.

\- Do not call any backend API.

---

**\# 11. FAQ PAGE \`/faq\`**

Create an accordion-based FAQ page.

Categories:

\- General.

\- Courses.

\- Payments.

\- Student Account.

\- Instructor Account.

\- Certificates.

\- Refunds.

Include search functionality.

---

**\# 12. LEGAL PAGES**

Create:

\- \`/privacy-policy\`

\- \`/terms\`

\- \`/refund-policy\`

Use a readable document layout with:

\- Page Title.

\- Last Updated.

\- Table of Contents.

\- Content Sections.

Use placeholder legal content clearly marked for later review.

---

**\# 13. AUTHENTICATION UI**

Create the following pages:

\- \`/login\`

\- \`/register\`

\- \`/forgot-password\`

\- \`/reset-password\`

\- \`/verify-email\`

\- \`/become-instructor\`

These are frontend demo flows only.

**\## 13.1 Login Page**

Fields:

\- Email.

\- Password.

Features:

\- Show / Hide Password.

\- Remember Me.

\- Forgot Password.

\- Login Button.

\- Register Link.

Also include:

\- Welcome Heading.

\- Short Description.

\- Brand Illustration.

On successful mock login:

\- Save demo user state.

\- Redirect based on selected demo role.

Do not implement real authentication.

**\## 13.2 Register Page**

Fields:

\- Full Name.

\- Email.

\- Password.

\- Confirm Password.

Features:

\- Password Visibility.

\- Password Strength Indicator.

\- Terms and Conditions Checkbox.

\- Register Button.

\- Login Link.

Validation:

\- All fields required.

\- Valid email.

\- Password length.

\- Password confirmation must match.

\- Terms checkbox required.

**\## 13.3 Forgot Password**

Fields:

\- Email.

After submission:

\- Show a success message.

\- Simulate password reset email.

**\## 13.4 Reset Password**

Fields:

\- New Password.

\- Confirm Password.

Include password validation.

**\## 13.5 Verify Email**

Create a clean verification screen.

Display:

\- Email Illustration.

\- Verification Message.

\- Resend Button.

\- Continue Button.

Simulate the verification process.

**\## 13.6 Become Instructor**

Create an instructor application form.

Fields:

\- Full Name.

\- Email.

\- Phone.

\- Professional Title.

\- Experience.

\- Skills.

\- Short Biography.

\- Profile Image.

\- Why Do You Want to Teach?

After submission:

\- Show application submitted successfully.

\- Save application in mock state.

---

**\# 14. STUDENT DASHBOARD**

Route prefix:

\`/student\`

Create a separate student dashboard layout.

**\## 14.1 Dashboard Layout**

Sidebar:

\- Dashboard.

\- My Learning.

\- My Courses.

\- Wishlist.

\- Cart.

\- Orders.

\- Certificates.

\- Reviews.

\- Notifications.

\- Profile.

\- Settings.

\- Logout.

Top Navbar:

\- Search.

\- Notifications.

\- Profile Dropdown.

Mobile:

\- Sidebar should become a drawer.

\- Add a menu button.

\- Maintain proper spacing.

**\## 14.2 Student Dashboard \`/student/dashboard\`**

Welcome Section:

"Welcome back, Student!"

Display summary cards:

\- Enrolled Courses.

\- Completed Courses.

\- Hours Learned.

\- Certificates Earned.

Learning Progress:

\- Overall Progress.

\- Weekly Activity.

\- Learning Statistics.

Charts:

\- Weekly Learning Activity.

\- Course Completion.

Continue Learning:

\- Course Thumbnail.

\- Course Title.

\- Instructor.

\- Progress Bar.

\- Continue Learning Button.

Recent Activity:

\- Recently Completed Lessons.

\- New Enrollments.

\- Certificates.

Recommended Courses:

\- Course Cards.

**\## 14.3 My Learning \`/student/my-learning\`**

Display:

\- All Courses.

\- In Progress.

\- Completed.

Each card:

\- Course Image.

\- Title.

\- Instructor.

\- Progress.

\- Last Accessed.

\- Continue Button.

Add search and sorting.

**\## 14.4 My Courses \`/student/my-courses\`**

Display purchased courses.

Include:

\- Course Details.

\- Purchase Date.

\- Progress.

\- Course Status.

\- Start Learning Button.

**\## 14.5 Learning Interface \`/student/learning/\[courseId\]\`**

This is an important page.

Create a professional video learning interface.

Layout:

Left / Main Area:

\- Video Player.

\- Current Lesson Title.

\- Lesson Description.

\- Previous Lesson.

\- Next Lesson.

\- Mark as Complete.

Right Sidebar:

\- Course Curriculum.

\- Expandable Sections.

\- Lesson List.

\- Completed Lesson Indicators.

\- Current Lesson Highlight.

Below Video:

\- Overview.

\- Notes.

\- Resources.

\- Q&A.

Features:

\- Lesson Navigation.

\- Mock Video Progress.

\- Lesson Completion.

\- Course Progress Update.

\- Expand / Collapse Curriculum.

Use a clean and distraction-free learning layout.

**\## 14.6 Wishlist \`/student/wishlist\`**

Display saved courses.

Each card:

\- Course Image.

\- Title.

\- Instructor.

\- Rating.

\- Price.

\- Remove Wishlist.

\- Add to Cart.

Show a proper empty state.

**\## 14.7 Cart \`/student/cart\`**

Display:

\- Selected Courses.

\- Course Price.

\- Discount.

\- Remove Item.

\- Coupon Input.

\- Subtotal.

\- Total.

Buttons:

\- Continue Shopping.

\- Proceed to Checkout.

Cart must work using mock state.

**\## 14.8 Checkout \`/student/checkout\`**

Create a realistic checkout UI.

Display:

\- Order Summary.

\- Course Details.

\- Price Breakdown.

\- Coupon Discount.

\- Final Total.

Payment Options:

\- Credit / Debit Card.

\- UPI.

\- Other Demo Payment Methods.

Important:

\- No real payment processing.

\- Do not collect or store real card details.

\- Use demo payment interactions only.

After mock payment:

\- Show order success screen.

\- Add course to student learning list.

\- Update mock order history.

\- Clear cart.

**\## 14.9 Orders \`/student/orders\`**

Display order history.

Columns:

\- Order ID.

\- Course.

\- Date.

\- Amount.

\- Payment Status.

\- Order Status.

\- View Details.

Add filters and pagination.

**\## 14.10 Certificates \`/student/certificates\`**

Display completed course certificates.

Each certificate:

\- Course Name.

\- Student Name.

\- Instructor.

\- Completion Date.

\- Certificate ID.

\- View Certificate.

\- Download Certificate.

Use a printable certificate template.

**\## 14.11 Reviews \`/student/reviews\`**

Display:

\- Submitted Reviews.

\- Course Name.

\- Rating.

\- Review.

\- Date.

Allow students to:

\- Add Review.

\- Edit Review.

\- Delete Review.

Only show review actions for demo-enrolled courses.

**\## 14.12 Notifications \`/student/notifications\`**

Display:

\- Course Updates.

\- New Announcements.

\- Purchase Notifications.

\- Learning Reminders.

Features:

\- Mark as Read.

\- Mark All as Read.

\- Delete Notification.

\- Filter by Type.

**\## 14.13 Profile \`/student/profile\`**

Fields:

\- Profile Image.

\- Full Name.

\- Email.

\- Phone.

\- Bio.

\- Location.

\- Social Links.

Buttons:

\- Edit Profile.

\- Save Changes.

\- Cancel.

**\## 14.14 Settings \`/student/settings\`**

Sections:

\- Account Settings.

\- Change Password UI.

\- Notification Preferences.

\- Privacy Preferences.

\- Delete Account Confirmation UI.

Use mock interactions only.

---

**\# 15. INSTRUCTOR DASHBOARD**

Route prefix:

\`/instructor\`

Create a separate instructor dashboard.

**\## 15.1 Instructor Sidebar**

\- Dashboard.

\- My Courses.

\- Create Course.

\- Students.

\- Analytics.

\- Earnings.

\- Payouts.

\- Reviews.

\- Profile.

\- Settings.

\- Logout.

**\## 15.2 Instructor Dashboard \`/instructor/dashboard\`**

Welcome Section:

"Welcome back, Instructor!"

Statistics Cards:

\- Total Courses.

\- Total Students.

\- Total Revenue.

\- Average Rating.

Charts:

\- Revenue Overview.

\- Student Enrollment.

\- Course Performance.

Recent Enrollments:

\- Student Name.

\- Course.

\- Enrollment Date.

\- Status.

Popular Courses:

\- Course Thumbnail.

\- Course Title.

\- Students.

\- Revenue.

\- Rating.

Recent Reviews:

\- Student.

\- Rating.

\- Review.

**\## 15.3 My Courses \`/instructor/courses\`**

Display instructor courses.

Tabs:

\- All.

\- Published.

\- Draft.

\- Pending Approval.

\- Rejected.

Course Card / Table:

\- Thumbnail.

\- Course Name.

\- Category.

\- Price.

\- Students.

\- Rating.

\- Status.

\- Actions.

Actions:

\- View.

\- Edit.

\- Duplicate.

\- Delete.

**\## 15.4 Create Course \`/instructor/courses/create\`**

Create a multi-step course creation form.

**\### Step 1: Basic Information**

Fields:

\- Course Title.

\- Subtitle.

\- Description.

\- Category.

\- Subcategory.

\- Course Level.

\- Language.

**\### Step 2: Course Media**

Fields:

\- Course Thumbnail.

\- Preview Video.

Use local image preview for demo uploads.

**\### Step 3: Pricing**

Fields:

\- Course Price.

\- Discount Price.

\- Free / Paid.

**\### Step 4: Curriculum**

Allow instructors to create:

\- Sections.

\- Lessons.

\- Lesson Titles.

\- Lesson Descriptions.

\- Lesson Duration.

\- Video Placeholder.

\- Resources.

Allow:

\- Add Section.

\- Add Lesson.

\- Edit Section.

\- Delete Section.

\- Reorder Lessons.

**\### Step 5: Requirements and Outcomes**

Fields:

\- Learning Outcomes.

\- Requirements.

\- Target Audience.

**\### Step 6: Review and Publish**

Show a complete course preview.

Buttons:

\- Save as Draft.

\- Submit for Approval.

All course creation must work with mock data.

**\## 15.5 Edit Course \`/instructor/courses/\[courseId\]/edit\`**

Allow instructors to edit their existing courses.

Reuse the course creation form.

**\## 15.6 Students \`/instructor/students\`**

Display enrolled students.

Columns:

\- Student Name.

\- Email.

\- Course.

\- Enrollment Date.

\- Progress.

\- Status.

Add search and filters.

**\## 15.7 Analytics \`/instructor/analytics\`**

Display:

\- Total Revenue.

\- Total Students.

\- Total Enrollments.

\- Course Completion Rate.

\- Average Rating.

Charts:

\- Revenue by Month.

\- Student Growth.

\- Course Performance.

Filters:

\- Last 7 Days.

\- Last 30 Days.

\- Last 6 Months.

\- Last 12 Months.

**\## 15.8 Earnings \`/instructor/earnings\`**

Display:

\- Total Earnings.

\- Available Balance.

\- Pending Balance.

\- Total Withdrawn.

Transaction Table:

\- Transaction ID.

\- Course.

\- Amount.

\- Date.

\- Status.

**\## 15.9 Payouts \`/instructor/payouts\`**

Display payout history.

Include:

\- Request Payout Button.

\- Available Balance.

\- Payout History.

\- Payout Status.

Simulate payout requests.

Do not connect any payment service.

**\## 15.10 Reviews \`/instructor/reviews\`**

Display student reviews.

Allow:

\- View Review.

\- Filter Reviews.

\- Reply to Review using mock interactions.

**\## 15.11 Instructor Profile \`/instructor/profile\`**

Fields:

\- Profile Image.

\- Name.

\- Professional Title.

\- Biography.

\- Experience.

\- Skills.

\- Social Links.

**\## 15.12 Instructor Settings \`/instructor/settings\`**

Sections:

\- Account Settings.

\- Password UI.

\- Notification Preferences.

\- Payment Information Demo UI.

\- Profile Visibility.

---

**\# 16. ADMIN DASHBOARD**

Route prefix:

\`/admin\`

Admin must have a separate layout and sidebar.

**\## 16.1 Admin Sidebar**

\- Dashboard.

\- Users.

\- Students.

\- Instructors.

\- Instructor Applications.

\- Courses.

\- Course Approvals.

\- Categories.

\- Orders.

\- Payments.

\- Refunds.

\- Coupons.

\- Reviews.

\- Support.

\- Payouts.

\- Banners.

\- Announcements.

\- Settings.

\- Logout.

**\## 16.2 Admin Dashboard \`/admin/dashboard\`**

Welcome Section:

"Welcome to Admin Dashboard"

Statistics:

\- Total Revenue.

\- Total Students.

\- Total Instructors.

\- Total Courses.

\- Total Orders.

\- Pending Applications.

Charts:

\- Revenue Analytics.

\- User Growth.

\- Course Enrollments.

\- Sales Overview.

Recent Orders:

\- Order ID.

\- Student.

\- Course.

\- Amount.

\- Status.

Recent Activities:

\- New Student.

\- New Instructor.

\- New Course.

\- New Order.

**\## 16.3 Users \`/admin/users\`**

Display all platform users.

Columns:

\- User Image.

\- Name.

\- Email.

\- Role.

\- Registration Date.

\- Status.

\- Actions.

Actions:

\- View.

\- Edit.

\- Suspend.

\- Activate.

\- Delete.

Include:

\- Search.

\- Role Filters.

\- Status Filters.

\- Pagination.

**\## 16.4 Students \`/admin/students\`**

Display:

\- Student Name.

\- Email.

\- Enrolled Courses.

\- Total Spending.

\- Registration Date.

\- Status.

**\## 16.5 Instructors \`/admin/instructors\`**

Display:

\- Instructor Name.

\- Email.

\- Total Courses.

\- Total Students.

\- Total Earnings.

\- Rating.

\- Status.

Actions:

\- View Profile.

\- Activate.

\- Suspend.

**\## 16.6 Instructor Applications \`/admin/instructor-applications\`**

Display all applications.

Application Details:

\- Applicant Name.

\- Email.

\- Experience.

\- Skills.

\- Biography.

\- Application Date.

\- Status.

Actions:

\- View Application.

\- Approve.

\- Reject.

Show confirmation dialogs before actions.

**\## 16.7 Courses \`/admin/courses\`**

Display all courses.

Filters:

\- Published.

\- Draft.

\- Pending.

\- Rejected.

Actions:

\- View.

\- Edit.

\- Approve.

\- Reject.

\- Delete.

**\## 16.8 Course Approvals \`/admin/course-approvals\`**

Display courses awaiting approval.

Show:

\- Course Information.

\- Instructor Information.

\- Course Description.

\- Curriculum Preview.

\- Price.

\- Thumbnail.

Actions:

\- Approve Course.

\- Reject Course.

\- Request Changes.

**\## 16.9 Categories \`/admin/categories\`**

Admin can manage categories.

Features:

\- Add Category.

\- Edit Category.

\- Delete Category.

\- Category Image.

\- Category Description.

\- Category Status.

**\## 16.10 Orders \`/admin/orders\`**

Display all orders.

Columns:

\- Order ID.

\- Student.

\- Course.

\- Amount.

\- Date.

\- Payment Status.

\- Order Status.

Add filters and search.

**\## 16.11 Payments \`/admin/payments\`**

Display demo payment transactions.

Fields:

\- Transaction ID.

\- User.

\- Order ID.

\- Amount.

\- Payment Method.

\- Date.

\- Status.

**\## 16.12 Refunds \`/admin/refunds\`**

Display refund requests.

Actions:

\- View Request.

\- Approve Refund.

\- Reject Refund.

All actions should update mock data.

**\## 16.13 Coupons \`/admin/coupons\`**

Features:

\- Create Coupon.

\- Edit Coupon.

\- Delete Coupon.

\- Activate / Deactivate.

Coupon Fields:

\- Coupon Code.

\- Discount Type.

\- Discount Value.

\- Minimum Purchase.

\- Expiry Date.

\- Usage Limit.

\- Status.

**\## 16.14 Reviews \`/admin/reviews\`**

Display all student reviews.

Actions:

\- View.

\- Hide.

\- Approve.

\- Delete.

**\## 16.15 Support \`/admin/support\`**

Display support tickets.

Fields:

\- Ticket ID.

\- User.

\- Subject.

\- Date.

\- Priority.

\- Status.

Actions:

\- View Ticket.

\- Reply.

\- Close Ticket.

Use demo interactions.

**\## 16.16 Payouts \`/admin/payouts\`**

Display instructor payout requests.

Fields:

\- Instructor.

\- Amount.

\- Request Date.

\- Payment Method.

\- Status.

Actions:

\- Approve.

\- Reject.

\- Mark as Paid.

**\## 16.17 Banners \`/admin/banners\`**

Features:

\- Create Banner.

\- Edit Banner.

\- Delete Banner.

\- Activate / Deactivate.

Fields:

\- Title.

\- Description.

\- Image.

\- Button Text.

\- Button Link.

\- Display Status.

**\## 16.18 Announcements \`/admin/announcements\`**

Features:

\- Create Announcement.

\- Edit Announcement.

\- Delete Announcement.

\- Publish / Unpublish.

Fields:

\- Title.

\- Description.

\- Target Audience.

\- Publish Date.

\- Status.

**\## 16.19 Admin Settings \`/admin/settings\`**

Sections:

\- Platform Information.

\- General Settings.

\- Branding.

\- Contact Information.

\- Notification Settings.

\- Demo Configuration.

Use mock data only.

---

**\# 17. GLOBAL FUNCTIONAL REQUIREMENTS**

The following functionality must work throughout the frontend.

**\## 17.1 Navigation**

\- All internal links should work.

\- Sidebar links should navigate correctly.

\- Active route should be highlighted.

\- Breadcrumbs should work.

\- Back navigation should work where appropriate.

\- Mobile navigation should work.

**\## 17.2 Search**

Implement search for:

\- Courses.

\- Categories.

\- Instructors.

\- Students.

\- Orders.

\- Users.

Use local mock data.

**\## 17.3 Filters**

All available filters should work.

Do not create filters that only look functional.

**\## 17.4 Sorting**

Sorting should work for:

\- Price.

\- Rating.

\- Date.

\- Popularity.

\- Name.

**\## 17.5 Pagination**

Implement pagination for large lists.

**\## 17.6 Wishlist**

\- Add course.

\- Remove course.

\- Update wishlist count.

\- Persist demo state.

**\## 17.7 Cart**

\- Add course.

\- Remove course.

\- Update total.

\- Apply mock coupon.

\- Clear cart.

**\## 17.8 Forms**

Every form should have:

\- Proper labels.

\- Validation.

\- Error messages.

\- Loading state.

\- Success feedback.

\- Cancel action where required.

**\## 17.9 Notifications**

Use toast notifications for:

\- Success.

\- Error.

\- Warning.

\- Information.

**\## 17.10 Confirmation Dialogs**

Use confirmation dialogs before:

\- Delete.

\- Remove.

\- Suspend.

\- Reject.

\- Refund.

\- Logout where appropriate.

**\## 17.11 Empty States**

Create attractive empty states for:

\- No Courses.

\- Empty Wishlist.

\- Empty Cart.

\- No Notifications.

\- No Orders.

\- No Reviews.

\- No Search Results.

**\## 17.12 Loading States**

Use:

\- Skeleton Loaders.

\- Button Loading Indicators.

\- Page Loading States.

**\## 17.13 Error States**

Create:

\- 404 Page.

\- Error Page.

\- Empty Search Results.

\- Form Error States.

---

**\# 18. RESPONSIVE DESIGN**

The entire platform must be fully responsive.

**\## Desktop**

\- Full navbar.

\- Multi-column layouts.

\- Fixed dashboard sidebar.

\- Wide data tables.

\- Proper content width.

**\## Tablet**

\- Collapsible navigation.

\- Two-column course grid.

\- Responsive dashboard layout.

\- Scrollable tables where necessary.

**\## Mobile**

\- Hamburger navigation.

\- Single-column layouts.

\- Full-width buttons where appropriate.

\- Mobile-friendly forms.

\- Dashboard sidebar as a drawer.

\- Course cards stacked vertically.

\- Charts adjusted to available width.

\- No horizontal page overflow.

Test at:

\- 375px.

\- 425px.

\- 768px.

\- 1024px.

\- 1440px.

---

**\# 19. UI/UX QUALITY REQUIREMENTS**

These requirements apply to every page.

1\. Keep the interface simple and easy to understand.

2\. Maintain consistent spacing.

3\. Use clear visual hierarchy.

4\. Avoid overcrowded layouts.

5\. Use readable typography.

6\. Keep primary actions visible.

7\. Use consistent buttons.

8\. Use consistent cards.

9\. Use consistent form styles.

10\. Maintain proper contrast.

11\. Use subtle hover effects.

12\. Use smooth transitions.

13\. Avoid unnecessary animations.

14\. Use meaningful icons.

15\. Use helpful tooltips where needed.

16\. Use proper empty states.

17\. Use proper loading states.

18\. Avoid browser alert boxes.

19\. Use modern modal dialogs.

20\. Maintain a premium professional appearance.

Do not make every section look identical.

Use visual variety while maintaining the same design system.

---

**\# 20. MOCK DATA REQUIREMENTS**

Create realistic mock data.

Minimum data:

\| Data \| Minimum Quantity \|

\|---\|---:\|

\| Courses \| 20 \|

\| Categories \| 10 \|

\| Instructors \| 8 \|

\| Students \| 10 \|

\| Testimonials \| 8 \|

\| Orders \| 10 \|

\| Reviews \| 15 \|

\| Notifications \| 10 \|

\| Coupons \| 5 \|

\| Support Tickets \| 5 \|

\| Announcements \| 5 \|

\| Monthly Analytics \| 6 months \|

Each course should have:

\- Unique ID.

\- Slug.

\- Title.

\- Description.

\- Thumbnail.

\- Instructor.

\- Category.

\- Price.

\- Original Price.

\- Rating.

\- Reviews.

\- Students.

\- Duration.

\- Level.

\- Language.

\- Lessons.

\- Curriculum.

\- Learning Outcomes.

\- Requirements.

\- Status.

Create separate mock data files.

Do not hardcode large arrays directly inside page components.

---

**\# 21. DEMO AUTHENTICATION AND ROLE MANAGEMENT**

Create frontend-only demo authentication.

Demo roles:

\- Student.

\- Instructor.

\- Admin.

Provide demo login credentials in the login page.

Example:

Student:

student@example.com

Instructor:

instructor@example.com

Admin:

admin@example.com

Use a clearly labelled demo password for all three accounts.

On login:

\- Read selected demo credentials.

\- Set demo user state.

\- Save non-sensitive demo state.

\- Redirect to the correct dashboard.

On logout:

\- Clear demo user state.

\- Redirect to homepage.

Important:

This is not secure authentication.

Do not store real passwords or sensitive information in LocalStorage.

Protect dashboard routes at the frontend demo level.

If a guest opens a dashboard route:

\- Redirect to login.

If a student opens an instructor or admin route:

\- Show an unauthorized page or redirect to their own dashboard.

These restrictions are for UI demonstration only and are not real
security.

---

**\# 22. STATE MANAGEMENT**

Use Context API or Zustand.

Create separate state management for:

\- Authentication Demo State.

\- Wishlist.

\- Cart.

\- Notifications.

\- Courses.

\- Student Learning Progress.

\- Instructor Courses.

\- Admin Management.

Persist only necessary non-sensitive demo state in LocalStorage.

Avoid unnecessary global state.

Use reusable hooks where appropriate.

---

**\# 23. PROJECT FOLDER STRUCTURE**

Use the following structure as the main reference for the Online Course
Selling Platform.

The structure is inspired by a scalable Next.js App Router project. Keep
route files, UI components, mock data, state management, validation, and
helper functions separate.

The project root is `frontend/`. If the existing Next.js project is
already inside a folder with another name, do not rename or move it only
to match this example. Apply the structure inside the existing Next.js
project root.

``` text
frontend/
├── public/
│   ├── images/
│   │   ├── landing/
│   │   ├── courses/
│   │   ├── categories/
│   │   ├── instructors/
│   │   ├── testimonials/
│   │   └── auth/
│   ├── icons/
│   ├── logo/
│   └── fonts/
│
├── scripts/
│   └── generate-og-image.js
│
├── src/
│   ├── app/
│   │   ├── (landing)/
│   │   │   ├── page.tsx
│   │   │   ├── courses/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [slug]/
│   │   │   │       └── page.tsx
│   │   │   ├── categories/
│   │   │   │   └── [slug]/
│   │   │   │       └── page.tsx
│   │   │   ├── instructors/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [slug]/
│   │   │   │       └── page.tsx
│   │   │   ├── about/
│   │   │   │   └── page.tsx
│   │   │   ├── contact/
│   │   │   │   └── page.tsx
│   │   │   ├── faq/
│   │   │   │   └── page.tsx
│   │   │   ├── privacy-policy/
│   │   │   │   └── page.tsx
│   │   │   ├── terms/
│   │   │   │   └── page.tsx
│   │   │   ├── refund-policy/
│   │   │   │   └── page.tsx
│   │   │   └── layout.tsx
│   │   │
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   ├── register/
│   │   │   │   └── page.tsx
│   │   │   ├── forgot-password/
│   │   │   │   └── page.tsx
│   │   │   ├── reset-password/
│   │   │   │   └── page.tsx
│   │   │   ├── verify-email/
│   │   │   │   └── page.tsx
│   │   │   ├── become-instructor/
│   │   │   │   └── page.tsx
│   │   │   └── layout.tsx
│   │   │
│   │   ├── (dashboard)/
│   │   │   ├── student/
│   │   │   │   ├── layout.tsx
│   │   │   │   ├── dashboard/page.tsx
│   │   │   │   ├── my-learning/page.tsx
│   │   │   │   ├── my-courses/page.tsx
│   │   │   │   ├── learning/[courseId]/page.tsx
│   │   │   │   ├── wishlist/page.tsx
│   │   │   │   ├── cart/page.tsx
│   │   │   │   ├── checkout/page.tsx
│   │   │   │   ├── orders/page.tsx
│   │   │   │   ├── certificates/page.tsx
│   │   │   │   ├── reviews/page.tsx
│   │   │   │   ├── notifications/page.tsx
│   │   │   │   ├── profile/page.tsx
│   │   │   │   └── settings/page.tsx
│   │   │   │
│   │   │   ├── instructor/
│   │   │   │   ├── layout.tsx
│   │   │   │   ├── dashboard/page.tsx
│   │   │   │   ├── courses/page.tsx
│   │   │   │   ├── courses/create/page.tsx
│   │   │   │   ├── courses/[courseId]/edit/page.tsx
│   │   │   │   ├── students/page.tsx
│   │   │   │   ├── analytics/page.tsx
│   │   │   │   ├── earnings/page.tsx
│   │   │   │   ├── payouts/page.tsx
│   │   │   │   ├── reviews/page.tsx
│   │   │   │   ├── profile/page.tsx
│   │   │   │   └── settings/page.tsx
│   │   │   │
│   │   │   └── admin/
│   │   │       ├── layout.tsx
│   │   │       ├── dashboard/page.tsx
│   │   │       ├── users/page.tsx
│   │   │       ├── students/page.tsx
│   │   │       ├── instructors/page.tsx
│   │   │       ├── instructor-applications/page.tsx
│   │   │       ├── courses/page.tsx
│   │   │       ├── course-approvals/page.tsx
│   │   │       ├── categories/page.tsx
│   │   │       ├── orders/page.tsx
│   │   │       ├── payments/page.tsx
│   │   │       ├── refunds/page.tsx
│   │   │       ├── coupons/page.tsx
│   │   │       ├── reviews/page.tsx
│   │   │       ├── support/page.tsx
│   │   │       ├── payouts/page.tsx
│   │   │       ├── banners/page.tsx
│   │   │       ├── announcements/page.tsx
│   │   │       └── settings/page.tsx
│   │   │
│   │   ├── error.tsx
│   │   ├── global-error.tsx
│   │   ├── not-found.tsx
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── favicon.ico
│   │   ├── opengraph-image.png
│   │   ├── twitter-image.png
│   │   ├── robots.ts
│   │   └── sitemap.ts
│   │
│   ├── components/
│   │   ├── auth/
│   │   ├── common/
│   │   ├── landing/
│   │   │   ├── home/
│   │   │   ├── courses/
│   │   │   ├── categories/
│   │   │   ├── instructors/
│   │   │   ├── about/
│   │   │   ├── contact/
│   │   │   └── layout/
│   │   ├── student/
│   │   ├── instructor/
│   │   ├── admin/
│   │   └── ui/
│   │
│   ├── config/
│   │   └── site.ts
│   │
│   ├── hooks/
│   │
│   ├── lib/
│   │   ├── services/
│   │   │   ├── course.service.ts
│   │   │   ├── category.service.ts
│   │   │   ├── instructor.service.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── cart.service.ts
│   │   │   ├── wishlist.service.ts
│   │   │   └── order.service.ts
│   │   └── utils.ts
│   │
│   ├── providers/
│   │   ├── AppProvider.tsx
│   │   ├── AuthProvider.tsx
│   │   ├── QueryProvider.tsx
│   │   └── ToastProvider.tsx
│   │
│   ├── store/
│   │   ├── slices/
│   │   │   ├── authSlice.ts
│   │   │   ├── cartSlice.ts
│   │   │   ├── wishlistSlice.ts
│   │   │   └── uiSlice.ts
│   │   ├── hooks.ts
│   │   └── index.ts
│   │
│   ├── data/
│   │   ├── courses.ts
│   │   ├── categories.ts
│   │   ├── instructors.ts
│   │   ├── students.ts
│   │   ├── testimonials.ts
│   │   ├── orders.ts
│   │   ├── reviews.ts
│   │   ├── notifications.ts
│   │   ├── coupons.ts
│   │   └── index.ts
│   │
│   ├── types/
│   │   ├── auth.types.ts
│   │   ├── course.types.ts
│   │   ├── category.types.ts
│   │   ├── instructor.types.ts
│   │   ├── student.types.ts
│   │   ├── order.types.ts
│   │   ├── review.types.ts
│   │   ├── notification.types.ts
│   │   ├── common.types.ts
│   │   └── index.ts
│   │
│   ├── utils/
│   │   ├── formatCurrency.ts
│   │   ├── formatDate.ts
│   │   ├── calculations.ts
│   │   └── constants.ts
│   │
│   └── validations/
│       ├── auth.validation.ts
│       ├── contact.validation.ts
│       ├── course.validation.ts
│       └── index.ts
│
├── .env.example
├── .gitignore
├── AGENTS.md
├── SRS.md
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── package-lock.json
├── postcss.config.mjs
├── README.md
└── tsconfig.json
```

### 23.1 Folder and File Responsibilities

-   `src/app/`: Next.js App Router pages, route layouts, error pages,
    and SEO files.
-   `src/app/(landing)/`: Public website routes. The route-group name
    does not appear in the URL. For example,
    `(landing)/courses/page.tsx` opens at `/courses`.
-   `src/app/(auth)/`: Login, registration, and other authentication
    demo pages. The route-group name does not appear in the URL.
-   `src/app/(dashboard)/`: Student, Instructor, and Admin route areas.
    Their URLs remain `/student/...`, `/instructor/...`, and
    `/admin/...`.
-   `src/components/`: Reusable UI components, grouped by feature and
    user role.
-   `src/components/ui/`: Shadcn UI components.
-   `src/config/`: Static application and website configuration.
-   `src/hooks/`: Reusable React hooks.
-   `src/lib/services/`: Frontend services that read and update mock
    data. These must not call a backend API.
-   `src/providers/`: Application-wide providers such as state, demo
    authentication, and toast providers.
-   `src/store/`: Global frontend state and its slices.
-   `src/data/`: Separate realistic mock data files. Do not put large
    mock arrays directly inside page components.
-   `src/types/`: Shared TypeScript types and interfaces.
-   `src/utils/`: Small reusable helper functions.
-   `src/validations/`: Zod validation schemas for forms.
-   `public/`: Static images, icons, logos, and other assets.
-   `scripts/`: Optional local scripts for project assets or development
    tasks.

### 23.2 Important Routing Rules

1.  Every URL route must have the correct `page.tsx` file.
2.  Use `layout.tsx` for shared layouts.
3.  Keep the public website layout separate from authentication and
    dashboard layouts.
4.  Keep Student, Instructor, and Admin layouts separate from each
    other.
5.  Route groups such as `(landing)`, `(auth)`, and `(dashboard)`
    organize files but do not become part of the URL.
6.  Dynamic routes must use the exact folder names `[slug]` and
    `[courseId]` where specified.
7.  Use Next.js `Link` for internal navigation.
8.  Do not create duplicate routes for the same URL.
9.  Do not create unnecessary files or folders just to match this
    example. Add folders when a real feature needs them.
10. Keep the route structure aligned with the routes defined in the
    relevant SRS sections.

### 23.3 Frontend-Only Architecture Rules

1.  All services must use local mock data and frontend state.
2.  Do not create backend API routes, database models, database
    connections, or server APIs.
3.  Do not add backend-oriented folders such as controllers, models, or
    database configuration.
4.  Use LocalStorage only for necessary, non-sensitive demo state.
5.  Never store real passwords, card details, or sensitive personal
    information in LocalStorage.
6.  Keep mock data separate from UI components.
7.  Keep components focused and reusable; avoid making one very large
    component for an entire feature.
8.  The exact folder structure may be extended when required, but do not
    change the agreed route URLs or project architecture without a clear
    reason.

This structure is the required architectural reference for the project.
Adapt it to the existing Next.js project instead of deleting working
files or recreating the project unnecessarily.

------------------------------------------------------------------------

**\# 24. REUSABLE COMPONENTS**

Create reusable components.

**\### Public Components**

\- Navbar.

\- Footer.

\- HeroSection.

\- CourseCard.

\- CategoryCard.

\- InstructorCard.

\- TestimonialCard.

\- SectionHeading.

\- SearchBar.

\- FilterSidebar.

\- Pagination.

**\### Dashboard Components**

\- DashboardSidebar.

\- DashboardNavbar.

\- StatCard.

\- ChartCard.

\- DataTable.

\- Breadcrumb.

\- ProfileDropdown.

\- NotificationDropdown.

**\### Common Components**

\- Button.

\- Input.

\- Select.

\- Textarea.

\- Checkbox.

\- Modal.

\- ConfirmationDialog.

\- Tabs.

\- Accordion.

\- Badge.

\- Avatar.

\- Skeleton.

\- EmptyState.

\- LoadingState.

Do not duplicate the same UI code across multiple pages.

---

**\# 25. ACCESSIBILITY**

Follow basic accessibility practices.

\- Use semantic HTML.

\- Add labels to form inputs.

\- Add alt text to meaningful images.

\- Maintain readable contrast.

\- Support keyboard navigation.

\- Provide visible focus states.

\- Use accessible modal dialogs.

\- Use proper button labels.

\- Do not rely only on color to communicate status.

---

**\# 26. SEO AND PERFORMANCE**

Implement frontend SEO basics.

\- Unique page titles.

\- Meta descriptions.

\- Open Graph metadata.

\- Meaningful headings.

\- Semantic HTML.

\- Optimized images.

\- Lazy loading where appropriate.

\- Avoid unnecessary client-side JavaScript.

\- Use Next.js image optimization where suitable.

Keep the application fast and lightweight.

---

**\# 27. DEVELOPMENT PHASES**

Do not attempt to build the entire platform in one step.

Develop it in phases.

**\## PHASE 1 -- Project Setup**

\- Inspect existing project.

\- Configure Next.js.

\- Configure TypeScript.

\- Configure Tailwind CSS.

\- Configure Shadcn UI.

\- Configure Lucide React.

\- Create global design tokens.

\- Create common components.

\- Establish folder structure.

First verify that the project runs without errors.

**\## PHASE 2 -- Public Website**

Build:

\- Navbar.

\- Footer.

\- Homepage.

\- Courses.

\- Course Details.

\- Categories.

\- Instructors.

\- Instructor Profile.

\- About.

\- Contact.

\- FAQ.

\- Legal Pages.

Complete and test the public website before moving forward.

**\## PHASE 3 -- Authentication UI**

Build:

\- Login.

\- Register.

\- Forgot Password.

\- Reset Password.

\- Verify Email.

\- Become Instructor.

\- Demo Role Selection.

**\## PHASE 4 -- Student Dashboard**

Build all student dashboard pages.

Test:

\- Wishlist.

\- Cart.

\- Checkout.

\- Learning Interface.

\- Progress.

\- Certificates.

\- Orders.

**\## PHASE 5 -- Instructor Dashboard**

Build:

\- Instructor Dashboard.

\- Course Management.

\- Course Creation.

\- Course Editing.

\- Students.

\- Analytics.

\- Earnings.

\- Payouts.

\- Reviews.

\- Settings.

**\## PHASE 6 -- Admin Dashboard**

Build all admin management pages.

Test:

\- User Management.

\- Instructor Applications.

\- Course Approvals.

\- Orders.

\- Payments.

\- Refunds.

\- Coupons.

\- Support.

\- Payouts.

**\## PHASE 7 -- Final Testing**

Test:

\- All routes.

\- All buttons.

\- All forms.

\- All filters.

\- All modals.

\- All navigation.

\- All dashboard layouts.

\- All mock interactions.

\- Responsive design.

\- Console errors.

\- Missing images.

\- TypeScript errors.

---

**\# 28. IMPORTANT INSTRUCTIONS FOR ANTIGRAVITY AI**

Follow these instructions strictly.

1\. First inspect the existing project structure.

2\. Do not delete existing files without a valid reason.

3\. Do not change the technology stack unnecessarily.

4\. Follow the SRS carefully.

5\. Use reusable components.

6\. Use clean and readable TypeScript.

7\. Keep components organized.

8\. Avoid unnecessary code duplication.

9\. Do not create a backend.

10\. Do not connect MongoDB.

11\. Do not create real authentication.

12\. Do not connect real payment gateways.

13\. Use realistic mock data.

14\. Make all frontend interactions functional.

15\. Do not leave buttons non-functional.

16\. Do not use placeholder text such as Lorem Ipsum.

17\. Use meaningful content.

18\. Maintain consistent UI across all pages.

19\. Follow the approved color palette exactly.

20\. Never introduce blue, navy, indigo, cyan, teal, orange, yellow,
peach, golden, or warm beige colors.

21\. Check responsive design after completing each major section.

22\. Fix errors before moving to the next phase.

23\. Do not build all phases simultaneously.

24\. Maintain a progress checklist.

25\. Do not claim a feature is complete until it has been implemented
and tested.

**\## UI/UX PRIORITY**

The quality of UI/UX is extremely important.

Do not create a basic template-looking website.

The platform should look like a professionally designed commercial
learning platform.

Use:

\- Clean layouts.

\- Premium course cards.

\- Professional dashboards.

\- Beautiful typography.

\- Consistent spacing.

\- Subtle shadows.

\- Natural sage green accents.

\- High-quality images.

\- Meaningful icons.

\- Smooth interactions.

Every page should feel complete and polished.

---

**\# 29. FINAL ACCEPTANCE CRITERIA**

The project will be considered complete only when:

\- All public pages work without login.

\- All public navigation links work.

\- Login and registration demo flows work.

\- Student dashboard works.

\- Instructor dashboard works.

\- Admin dashboard works.

\- Course listing and filtering work.

\- Course details pages work.

\- Wishlist works.

\- Cart works.

\- Mock checkout works.

\- Learning progress works.

\- Instructor course creation works.

\- Admin course approval works.

\- All forms have validation.

\- All important buttons work.

\- All dashboards have realistic mock data.

\- All pages are responsive.

\- No major console errors exist.

\- No TypeScript errors exist.

\- No broken routes exist.

\- No blue or prohibited warm colors exist.

\- The complete application follows one consistent design system.

---

**\# 30. FINAL EXECUTION COMMAND**

Start by inspecting the existing project.

Then implement PHASE 1 and PHASE 2 only.

First establish the complete design system and reusable components.

After that, build the complete public-facing website.

Do not start authentication or dashboards until the public website is
completed, tested, and visually polished.

After completing each phase:

\- Explain what was created.

\- List completed features.

\- Mention any remaining work.

\- Fix errors before continuing.

The final goal is a complete, premium, responsive, professional online
course-selling platform with a consistent Natural Neutral + Sage Green
design system.
