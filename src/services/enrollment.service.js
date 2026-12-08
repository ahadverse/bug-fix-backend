const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");

const enrollCourse = async (studentId, courseId, batchId = null) => {
  const course = await Course.findById(courseId);
  if (!course) throw new Error("Course not found");

  if (batchId && !course.batches.id(batchId)) {
    throw new Error("Selected batch does not belong to this course");
  }

  // Check if already enrolled
  let enrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
  });

  if (enrollment) {
    throw new Error("Already enrolled in this course");
  }

  // Create new enrollment
  enrollment = await Enrollment.create({
    student: studentId,
    course: courseId,
    batchId,
    progress: { completedLessons: [], percent: 0 },
  });

  return enrollment;
};

const getMyEnrollments = async (studentId) => {
  const enrollments = await Enrollment.find({ student: studentId })
    .populate("course", "title instructorName price category tags")
    .sort({ createdAt: -1 });

  // skip records left over from courses that were deleted earlier
  return enrollments.filter((enrollment) => enrollment.course);
};

const completeLesson = async (enrollId, lessonId, studentId) => {
  // only the owner may update an enrollment
  const enrollment = await Enrollment.findOne({ _id: enrollId, student: studentId });
  if (!enrollment) throw new Error("Enrollment not found");

  const course = await Course.findById(enrollment.course);
  if (!course) throw new Error("Course not found");
  const lessonIds = course.syllabus.flatMap((mod) => mod.lessons.map((l) => String(l._id)));
  if (!lessonIds.includes(String(lessonId))) {
    throw new Error("Lesson not found in this course");
  }

  // avoid duplicates
  const alreadyDone = enrollment.progress.completedLessons
    .map(String)
    .includes(String(lessonId));

  if (!alreadyDone) {
    enrollment.progress.completedLessons.push(lessonId);
  }

  // calculate percent (only lessons that still exist count)
  const completed = enrollment.progress.completedLessons
    .filter((id) => lessonIds.includes(String(id))).length;
  enrollment.progress.percent = Math.round((completed / lessonIds.length) * 100);

  await enrollment.save();
  return enrollment;
};

module.exports = { enrollCourse, getMyEnrollments, completeLesson };
