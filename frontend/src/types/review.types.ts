export interface Review {
  id: string;
  courseId: string;
  courseTitle: string;
  instructorSlug: string;
  studentName: string;
  studentRole: string;
  studentImage: string;
  rating: number;
  date: string;
  comment: string;
}

export interface Testimonial {
  id: string;
  studentName: string;
  studentRole: string;
  studentImage: string;
  courseName: string;
  courseSlug: string;
  rating: number;
  reviewText: string;
}

