# Survive Accounting AI Context

## Product Mission

SurviveAccounting.com helps college accounting students pass introductory and intermediate accounting exams through highly practical exam prep content.

The platform should prioritize:

- Fast content creation for Lee

- Clear explanations for students

- Reusable accounting content

- Campus-specific organization without duplicating the same content repeatedly

- Long-term scalability across textbooks, professors, campuses, and courses

## Core Product Systems

We are building:

- CEQ system for Common Exam Questions

- Homework AI

- Journal Entry Builder

- T Account Builder

- Chapter organization

- Campus organization

- Greek organization portal

- Membership system

- Tutoring system

- Study Console

## Long-Term Vision

Survive Accounting should become a concept-tagged accounting learning platform.

The long-term goal is not to manually recreate content for every campus or textbook.

Instead:

- Accounting concepts are universal.

- Textbook chapters are not universal.

- Campuses, professors, syllabi, and textbooks organize the same accounting concepts in different sequences.

The platform should eventually allow a student to upload a syllabus and have the system extract:

- Course code

- Course title

- Professor

- Textbook

- Chapter schedule

- Exam dates

- Relevant learning path

Then the system should map Survive Accounting’s existing CEQs and teaching blocks to that student’s actual chapter schedule.

## Important Architecture Principle

Do not treat textbook chapter as the primary source of truth.

Preferred structure:

Concept → CEQ → Textbook Chapter Mapping → Campus/Course/Syllabus Learning Path

Avoid structure:

Course → Chapter → Question only

Chapter organization is useful for the student interface, but concept tagging should be the long-term foundation.

## CEQ System Vision

CEQs are the core content asset.

Each CEQ should eventually support:

- Question type

- Course type

- Primary concept

- Secondary concepts

- Difficulty

- Source textbook reference

- Original chapter/source

- Learning objective

- Explanation

- Student-facing tutor mode

- Optional journal entry block

- Optional T-account block

- Optional formula block

- Optional duplicate/clone functionality

The CEQ authoring tool should help Lee create content quickly.

The student/tutor mode should help students understand the question step-by-step.

## Textbook Mapping Vision

The same accounting concept may appear in different chapters across textbooks.

Example:

- Adjusting Entries might be Chapter 3 in one textbook

- Chapter 4 in another textbook

- Chapter 5 in another textbook

Therefore, CEQs should be tagged by concept first.

Later, textbook chapter maps can connect concepts to:

- McGraw-Hill

- Pearson

- Cengage

- Wiley

- Kieso

- Spiceland

- Other textbooks

## Campus Expansion Vision

The first 170 campuses can be researched manually over time.

Do not overbuild lead generation automation yet.

Future automation may help with:

- Course codes

- Course titles

- Professor emails

- Faculty pages

- Syllabus discovery

- Textbook identification

But the more important long-term automation is syllabus-driven content organization.

## Current Development Priority

Prioritize the content engine before growth automation.

Near-term order:

1. CEQ creation mode foundation

2. Duplicate CEQ feature

3. CEQ tutor mode

4. Journal Entry Builder integration

5. T Account Builder integration

6. Concept tagging

7. Chapter/course organization cleanup

8. Study Console polish

9. Homework AI

10. Greek portal / memberships

## Engineering Rules

- Prefer simple, maintainable code.

- Do not add unnecessary features.

- Do not do large rewrites unless clearly justified.

- Preserve existing working functionality.

- Separate admin/creation tools from student-facing tools.

- Favor reusable components.

- Explain database/schema changes before making them.

- Do not assume live Supabase access is available.

- Infer database structure from repository files, migrations, generated types, and Supabase client usage.

- Flag anything uncertain instead of guessing.

- Before editing code, provide a plan.

- After editing code, provide a plain-English summary and testing checklist.

## First Claude Code Task

Before writing code, study the repository and this context file.

Produce:

1. Current architecture summary

2. Main routes/pages/components

3. Current Supabase/database structure as best you can infer

4. Technical debt or bloat risks

5. What already supports the long-term vision

6. What conflicts with the long-term vision

7. Missing pieces for the CEQ system

8. Recommended next 5 development steps

9. What should not be changed yet

Do not write code until Lee approves a specific implementation step.
