-- ============================================================================
-- MIGRATION: Update Categories and Seed Questions
-- ============================================================================

-- 1. Drop existing category constraint
ALTER TABLE questions DROP CONSTRAINT IF EXISTS questions_category_check;

-- 2. Add new category constraint with expanded categories
ALTER TABLE questions ADD CONSTRAINT questions_category_check 
CHECK (category = ANY (ARRAY[
  'mental_health'::text,
  'academic_performance'::text,
  'academic_pressure'::text,
  'mental_health_reaction'::text,
  'social_support'::text,
  'lifestyle'::text,
  'protective_factors'::text,
  'behavioral'::text,
  'open_ended'::text
]));

-- 3. Clear existing questions and options (CAUTION: This deletes all data)
DELETE FROM assessment_answers;
DELETE FROM assessment_text_answers;
DELETE FROM question_options;
DELETE FROM questions;

-- 4. Reset sequences
ALTER SEQUENCE questions_id_seq RESTART WITH 1;
ALTER SEQUENCE question_options_id_seq RESTART WITH 1;

-- ============================================================================
-- SECTION A: Mental Health (mental_health)
-- ============================================================================

INSERT INTO questions (question_text, category, question_type, max_score, is_reverse_scored, is_active) VALUES
('I feel stressed due to academic responsibilities.', 'mental_health', 'likert', 5, false, true),
('I often feel anxious about my future.', 'mental_health', 'likert', 5, false, true),
('I experience difficulty concentrating on tasks.', 'mental_health', 'likert', 5, false, true),
('I feel emotionally stable most of the time.', 'mental_health', 'likert', 5, true, true),
('I have trouble sleeping due to stress.', 'mental_health', 'likert', 5, false, true);

-- ============================================================================
-- SECTION B: Academic Performance (academic_performance)
-- ============================================================================

INSERT INTO questions (question_text, category, question_type, max_score, is_reverse_scored, is_active) VALUES
('I am satisfied with my current academic performance.', 'academic_performance', 'likert', 5, true, true),
('I feel my grades reflect my effort and abilities.', 'academic_performance', 'likert', 5, true, true),
('I struggle to keep up with coursework.', 'academic_performance', 'likert', 5, false, true),
('I feel confident in my academic abilities.', 'academic_performance', 'likert', 5, true, true);

-- ============================================================================
-- SECTION C: Academic Pressure (academic_pressure)
-- ============================================================================

INSERT INTO questions (question_text, category, question_type, max_score, is_reverse_scored, is_active) VALUES
('I feel overwhelmed by the amount of work I have to do.', 'academic_pressure', 'likert', 5, false, true),
('I feel pressure to meet academic expectations.', 'academic_pressure', 'likert', 5, false, true),
('I worry about failing or not meeting standards.', 'academic_pressure', 'likert', 5, false, true),
('I feel I have enough time to complete my assignments.', 'academic_pressure', 'likert', 5, true, true),
('Deadlines cause me significant stress.', 'academic_pressure', 'likert', 5, false, true);

-- ============================================================================
-- SECTION D: Mental Reaction (mental_health_reaction)
-- ============================================================================

INSERT INTO questions (question_text, category, question_type, max_score, is_reverse_scored, is_active) VALUES
('I feel irritable or easily frustrated.', 'mental_health_reaction', 'likert', 5, false, true),
('I experience mood swings frequently.', 'mental_health_reaction', 'likert', 5, false, true),
('I feel sad or down without a clear reason.', 'mental_health_reaction', 'likert', 5, false, true),
('I can manage my emotions effectively.', 'mental_health_reaction', 'likert', 5, true, true);

-- ============================================================================
-- SECTION E: Social Support (social_support)
-- ============================================================================

INSERT INTO questions (question_text, category, question_type, max_score, is_reverse_scored, is_active) VALUES
('I have friends or family I can talk to when stressed.', 'social_support', 'likert', 5, true, true),
('I feel supported by my peers.', 'social_support', 'likert', 5, true, true),
('I feel lonely even when I am around others.', 'social_support', 'likert', 5, true, true),
('I have someone who understands my struggles.', 'social_support', 'likert', 5, true, true),
('I feel isolated from my social circle.', 'social_support', 'likert', 5, false, true);

-- ============================================================================
-- SECTION F: Lifestyle (lifestyle)
-- ============================================================================

INSERT INTO questions (question_text, category, question_type, max_score, is_reverse_scored, is_active) VALUES
('I get enough sleep most nights.', 'lifestyle', 'likert', 5, true, true),
('I eat regular, balanced meals.', 'lifestyle', 'likert', 5, true, true),
('I engage in physical activity regularly.', 'lifestyle', 'likert', 5, true, true),
('I take breaks when I feel overwhelmed.', 'lifestyle', 'likert', 5, true, true),
('I feel physically exhausted most of the time.', 'lifestyle', 'likert', 5, false, true);

-- ============================================================================
-- SECTION G: Protective Factors (protective_factors)
-- ============================================================================

INSERT INTO questions (question_text, category, question_type, max_score, is_reverse_scored, is_active) VALUES
('I practice relaxation or mindfulness techniques.', 'protective_factors', 'likert', 5, true, true),
('I have hobbies or activities I enjoy.', 'protective_factors', 'likert', 5, true, true),
('I seek help when I need it.', 'protective_factors', 'likert', 5, true, true),
('I maintain a positive outlook despite challenges.', 'protective_factors', 'likert', 5, true, true);

-- ============================================================================
-- SECTION H: Behavioral (behavioral)
-- ============================================================================

INSERT INTO questions (question_text, category, question_type, max_score, is_reverse_scored, is_active) VALUES
('I procrastinate on important tasks.', 'behavioral', 'likert', 5, false, true),
('I avoid social situations due to anxiety.', 'behavioral', 'likert', 5, false, true),
('I have difficulty starting or completing tasks.', 'behavioral', 'likert', 5, false, true),
('I withdraw from activities I used to enjoy.', 'behavioral', 'likert', 5, false, true);

-- ============================================================================
-- SECTION I: Open-Ended (open_ended)
-- ============================================================================

INSERT INTO questions (question_text, category, question_type, max_score, is_reverse_scored, is_active) VALUES
('What are your main sources of stress currently?', 'open_ended', 'open_text', NULL, false, true),
('How do you typically cope with stress or difficult emotions?', 'open_ended', 'open_text', NULL, false, true),
('Is there anything else you would like to share about your mental health?', 'open_ended', 'open_text', NULL, false, true);

-- ============================================================================
-- CREATE DEFAULT OPTIONS FOR LIKERT QUESTIONS
-- ============================================================================

-- Get all likert question IDs
DO $$
DECLARE
    q_record RECORD;
BEGIN
    FOR q_record IN 
        SELECT id FROM questions WHERE question_type = 'likert' ORDER BY id
    LOOP
        INSERT INTO question_options (question_id, option_text, option_value) VALUES
        (q_record.id, 'Strongly Disagree', 1),
        (q_record.id, 'Disagree', 2),
        (q_record.id, 'Neutral', 3),
        (q_record.id, 'Agree', 4),
        (q_record.id, 'Strongly Agree', 5);
    END LOOP;
END $$;
