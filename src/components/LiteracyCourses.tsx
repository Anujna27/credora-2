import { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Lightbulb,
  Sparkles,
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

  const currentLesson = selectedCourse.lessons[lessonIndex];
  const totalLessons = LITERACY_COURSES.reduce((s, c) => s + c.lessons.length, 0);
  const overallPct = totalLessons > 0 ? Math.round((completedLessons.length / totalLessons) * 100) : 0;
  const xp = completedLessons.length * 50;
  const rank =
    xp >= 200 ? 'Wealth Builder' : xp >= 100 ? 'Smart Investor' : 'Finance Explorer';

  const handleSelectCourse = (course: Course) => {
    setSelectedCourse(course);
    setLessonIndex(0);
    setSelectedOption(null);
  };

  const handleAnswer = (idx: number) => {
    setSelectedOption(idx);
    if (idx === currentLesson.quiz.correctIndex && !completedLessons.includes(currentLesson.id)) {
      const updated = [...completedLessons, currentLesson.id];
      setCompletedLessons(updated);
      localStorage.setItem('credora_completed_lessons', JSON.stringify(updated));
    }
  };

  const isLessonDone = completedLessons.includes(currentLesson.id);

  return (
    <div className="space-y-6">
      {/* INDmoney-style Learning Progress & XP Header */}
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950/40 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
              <Sparkles className="h-3.5 w-3.5" />
              Credora Academy • India
            </div>
            <h2 className="mt-1 text-xl font-bold text-white">
              Financial Literacy Micro-Courses
            </h2>
            <p className="text-sm text-slate-400">
              Bite-sized, practical lessons on Indian personal finance, taxes, and SIPs.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center">
              <div className="flex items-center justify-center gap-1 text-xs font-semibold text-amber-400">
                <Flame className="h-3.5 w-3.5" /> {xp} XP
              </div>
              <p className="text-[11px] text-slate-400">{rank}</p>
            </div>
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-center">
              <div className="flex items-center justify-center gap-1 text-xs font-semibold text-emerald-400">
                <Award className="h-3.5 w-3.5" /> {completedLessons.length}/{totalLessons}
              </div>
              <p className="text-[11px] text-slate-400">Lessons Done</p>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex justify-between text-xs text-slate-400 mb-1.5">
            <span>Overall Curriculum Progress</span>
            <span className="font-semibold text-emerald-400">{overallPct}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-400 transition-all duration-300"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Course Cards */}
        <div className="space-y-3">
          {LITERACY_COURSES.map((course) => {
            const doneCount = course.lessons.filter((l) => completedLessons.includes(l.id)).length;
            const coursePct = Math.round((doneCount / course.lessons.length) * 100);
            const active = course.id === selectedCourse.id;
            return (
              <button
                key={course.id}
                onClick={() => handleSelectCourse(course)}
                className={`w-full text-left rounded-2xl border p-4 transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-950/30 shadow-lg shadow-emerald-950/20'
                    : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                  <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-emerald-400 font-medium">
                    {course.category} • {course.level}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {course.estimatedTime}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-white">{course.title}</h3>
                <p className="mt-1 text-xs text-slate-400 line-clamp-2">{course.description}</p>

                <div className="mt-3">
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                    <span>
                      {doneCount}/{course.lessons.length} lessons
                    </span>
                    <span className="text-emerald-400 font-medium">{coursePct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${coursePct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Lesson Reader & Interactive Quiz */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-emerald-400 uppercase tracking-wider">
                  {selectedCourse.title} • Lesson {lessonIndex + 1} of {selectedCourse.lessons.length}
                </span>
                {isLessonDone && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" /> Completed (+50 XP)
                  </span>
                )}
              </div>
              <h3 className="text-xl font-bold text-white mt-1">{currentLesson.title}</h3>
            </div>
            <div className="flex gap-1.5">
              {selectedCourse.lessons.map((l, idx) => (
                <button
                  key={l.id}
                  onClick={() => {
                    setLessonIndex(idx);
                    setSelectedOption(null);
                  }}
                  className={`h-8 w-8 rounded-lg text-xs font-semibold transition ${
                    idx === lessonIndex
                      ? 'bg-emerald-500 text-slate-950'
                      : completedLessons.includes(l.id)
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Step-by-step Concept Cards */}
          <div className="space-y-3">
            {currentLesson.content.map((para, i) => (
              <div
                key={i}
                className="flex gap-3 rounded-xl border border-slate-800/80 bg-slate-950/50 p-4"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-400">
                  {i + 1}
                </span>
                <p className="text-sm text-slate-300 leading-relaxed">{para}</p>
              </div>
            ))}
          </div>

          {/* Pro Tip / Rule of Thumb */}
          <div className="rounded-xl border border-sky-500/30 bg-sky-950/30 p-4">
            <p className="text-xs font-semibold text-sky-400 uppercase mb-1 flex items-center gap-1.5">
              <Lightbulb className="h-3.5 w-3.5" /> Rule of Thumb
            </p>
            <p className="text-sm text-slate-200">{currentLesson.keyTakeaway}</p>
          </div>

          {/* Interactive Quiz */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-emerald-400" />
                Quick Check: {currentLesson.quiz.question}
              </h4>
              <span className="text-[11px] font-semibold text-amber-400">+50 XP</span>
            </div>
            <div className="space-y-2">
              {currentLesson.quiz.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentLesson.quiz.correctIndex;
                let style = 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500';
                if (selectedOption !== null) {
                  if (isCorrect) style = 'border-emerald-500 bg-emerald-500/20 text-emerald-300';
                  else if (isSelected) style = 'border-rose-500 bg-rose-500/20 text-rose-300';
                }
                return (
                  <button
                    key={idx}
                    onClick={() => handleAnswer(idx)}
                    className={`w-full text-left rounded-xl border px-4 py-2.5 text-sm transition flex items-center justify-between ${style}`}
                  >
                    <span>{opt}</span>
                    {selectedOption !== null && isCorrect && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
            {selectedOption !== null && (
              <p className="text-xs text-slate-300 pt-1">{currentLesson.quiz.explanation}</p>
            )}
          </div>

          {/* Previous / Next Navigation */}
          <div className="flex items-center justify-between pt-2">
            <button
              disabled={lessonIndex === 0}
              onClick={() => {
                setLessonIndex((i) => i - 1);
                setSelectedOption(null);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>

            {lessonIndex < selectedCourse.lessons.length - 1 && (
              <button
                onClick={() => {
                  setLessonIndex((i) => i + 1);
                  setSelectedOption(null);
                }}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
              >
                Next Lesson <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
