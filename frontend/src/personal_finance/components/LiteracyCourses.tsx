import { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  Lightbulb,
} from 'lucide-react';
import { LITERACY_COURSES } from '../data/initialData';
import type { Course } from '../types/finance';

export function LiteracyCourses() {
  const [selectedCourse, setSelectedCourse] = useState<Course>(LITERACY_COURSES[0]);
  const [lessonIndex, setLessonIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [completedLessons, setCompletedLessons] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('credora_completed_lessons') || '[]');
    } catch {
      return [];
    }
  });

  const totalLessons = LITERACY_COURSES.reduce((sum, c) => sum + c.lessons.length, 0);
  const currentLesson = selectedCourse.lessons[lessonIndex] || selectedCourse.lessons[0];
  const isLessonDone = completedLessons.includes(currentLesson.id);

  function selectCourse(course: Course) {
    setSelectedCourse(course);
    setLessonIndex(0);
    setSelectedOption(null);
  }

  function markComplete() {
    if (!completedLessons.includes(currentLesson.id)) {
      const next = [...completedLessons, currentLesson.id];
      setCompletedLessons(next);
      try {
        localStorage.setItem('credora_completed_lessons', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
    }
  }

  return (
    <div className="pf-stack">
      {/* Hero Banner */}
      <section className="pf-learn-hero">
        <div className="pf-learn-hero-copy">
          <span className="pf-eyebrow">Credora Financial Academy</span>
          <h2>Build your financial confidence.</h2>
          <p>
            Structured, bite-sized lessons on budgeting, credit, investing, and long-term wealth
            planning.
          </p>
        </div>
        <div className="pf-learn-progress-box">
          <div className="pf-learn-prog-icon">
            <GraduationCap size={22} />
          </div>
          <div>
            <strong>
              {completedLessons.length} / {totalLessons} lessons completed
            </strong>
            <span>Progress saved automatically</span>
          </div>
        </div>
      </section>

      {/* Course Catalogue Grid */}
      <section className="pf-course-grid" aria-label="Course catalogue">
        {LITERACY_COURSES.map((course) => {
          const doneCount = course.lessons.filter((l) => completedLessons.includes(l.id)).length;
          const pct = course.lessons.length > 0 ? Math.round((doneCount / course.lessons.length) * 100) : 0;
          const isActive = selectedCourse.id === course.id;
          const isCompleted = doneCount === course.lessons.length && course.lessons.length > 0;

          return (
            <article
              key={course.id}
              className={`pf-course-card ${isActive ? 'active' : ''}`}
            >
              <div className="pf-course-card-top">
                <div className="pf-course-icon">
                  <BookOpen size={18} />
                </div>
                <span className="pf-level-badge">{course.level}</span>
              </div>

              <span className="pf-course-cat">{course.category}</span>
              <h3>{course.title}</h3>
              <p>{course.description}</p>

              <div className="pf-course-meta">
                <span>
                  <Clock size={13} /> {course.estimatedTime}
                </span>
                <span>{course.lessons.length} lessons</span>
              </div>

              <div className="pf-bar-track" style={{ marginTop: 10 }}>
                <div className="pf-bar-fill pf-fill-brand" style={{ width: `${pct}%` }} />
              </div>

              <button
                type="button"
                className={isActive ? 'pf-btn-primary' : 'pf-btn-outline'}
                style={{ marginTop: 14, width: '100%', justifyContent: 'center' }}
                onClick={() => selectCourse(course)}
              >
                {isCompleted ? (
                  <>
                    <Award size={15} />
                    <span>Review Course</span>
                  </>
                ) : doneCount > 0 ? (
                  <span>Continue Learning</span>
                ) : (
                  <span>Start Learning</span>
                )}
              </button>
            </article>
          );
        })}
      </section>

      {/* Active Lesson Reader */}
      <section className="pf-card pf-lesson-reader" aria-label="Active lesson">
        <div className="pf-lesson-head">
          <div>
            <span className="pf-course-cat">
              {selectedCourse.title} · Lesson {lessonIndex + 1} of {selectedCourse.lessons.length}
            </span>
            <h3>{currentLesson.title}</h3>
          </div>
          <span className="pf-level-badge">
            <Clock size={12} style={{ marginRight: 4 }} />
            {currentLesson.duration}
          </span>
        </div>

        <div className="pf-lesson-body">
          {currentLesson.content.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        <div className="pf-takeaway-box">
          <Lightbulb size={18} className="pf-icon-brand" />
          <div>
            <strong>Key Takeaway</strong>
            <p>{currentLesson.keyTakeaway}</p>
          </div>
        </div>

        <div className="pf-quiz-box">
          <h4>Quick Check: {currentLesson.quiz.question}</h4>
          <div className="pf-quiz-options">
            {currentLesson.quiz.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrect = idx === currentLesson.quiz.correctIndex;
              let cls = 'pf-quiz-opt';
              if (selectedOption !== null) {
                if (isCorrect) cls += ' correct';
                else if (isSelected) cls += ' wrong';
              }
              return (
                <button
                  key={idx}
                  type="button"
                  className={cls}
                  onClick={() => {
                    setSelectedOption(idx);
                    if (idx === currentLesson.quiz.correctIndex) markComplete();
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {selectedOption !== null && (
            <p className="pf-quiz-exp">{currentLesson.quiz.explanation}</p>
          )}
        </div>

        <div className="pf-lesson-footer">
          <button
            type="button"
            className="btn-ghost"
            disabled={lessonIndex === 0}
            onClick={() => {
              setLessonIndex((i) => Math.max(0, i - 1));
              setSelectedOption(null);
            }}
          >
            <ChevronLeft size={15} /> Previous
          </button>

          <button type="button" className="pf-btn-primary" onClick={markComplete}>
            <CheckCircle2 size={15} />
            <span>{isLessonDone ? 'Completed' : 'Mark Complete'}</span>
          </button>

          <button
            type="button"
            className="btn-ghost"
            disabled={lessonIndex >= selectedCourse.lessons.length - 1}
            onClick={() => {
              setLessonIndex((i) => Math.min(selectedCourse.lessons.length - 1, i + 1));
              setSelectedOption(null);
            }}
          >
            Next <ChevronRight size={15} />
          </button>
        </div>
      </section>
    </div>
  );
}
