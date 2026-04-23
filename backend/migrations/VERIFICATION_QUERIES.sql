-- ============================================================================
-- VERIFICATION QUERIES FOR QUESTIONNAIRE MIGRATION
-- ============================================================================

-- 1. Count total questions (should be 45)
SELECT COUNT(*) as total_questions FROM questions;

-- 2. Count by category
SELECT 
    category,
    COUNT(*) as count,
    SUM(CASE WHEN question_type = 'likert' THEN 1 ELSE 0 END) as likert_count,
    SUM(CASE WHEN question_type = 'open_text' THEN 1 ELSE 0 END) as open_text_count
FROM questions
GROUP BY category
ORDER BY category;

-- 3. Count reverse-scored questions
SELECT COUNT(*) as reverse_scored_count 
FROM questions 
WHERE is_reverse_scored = true;

-- 4. Verify all likert questions have 5 options
SELECT 
    q.id,
    q.question_text,
    COUNT(qo.id) as option_count
FROM questions q
LEFT JOIN question_options qo ON q.id = qo.question_id
WHERE q.question_type = 'likert'
GROUP BY q.id, q.question_text
HAVING COUNT(qo.id) != 5
ORDER BY q.id;
-- (Should return 0 rows)

-- 5. Verify open-text questions have no options
SELECT 
    q.id,
    q.question_text,
    COUNT(qo.id) as option_count
FROM questions q
LEFT JOIN question_options qo ON q.id = qo.question_id
WHERE q.question_type = 'open_text'
GROUP BY q.id, q.question_text
HAVING COUNT(qo.id) > 0
ORDER BY q.id;
-- (Should return 0 rows)

-- 6. List all questions with their details
SELECT 
    id,
    LEFT(question_text, 60) as question_preview,
    category,
    question_type,
    max_score,
    is_reverse_scored,
    is_active
FROM questions
ORDER BY id;

-- 7. Check option values are correct (1-5)
SELECT 
    question_id,
    option_text,
    option_value
FROM question_options
WHERE option_value NOT BETWEEN 1 AND 5
ORDER BY question_id, option_value;
-- (Should return 0 rows)

-- 8. Verify all active questions
SELECT COUNT(*) as active_questions 
FROM questions 
WHERE is_active = true;
-- (Should be 45)

-- 9. Sample question with options
SELECT 
    q.id,
    q.question_text,
    q.category,
    json_agg(
        json_build_object(
            'id', qo.id,
            'text', qo.option_text,
            'value', qo.option_value
        ) ORDER BY qo.option_value
    ) as options
FROM questions q
LEFT JOIN question_options qo ON q.id = qo.question_id
WHERE q.id = 1
GROUP BY q.id, q.question_text, q.category;

-- 10. Category distribution
SELECT 
    category,
    ROUND(COUNT(*)::numeric / (SELECT COUNT(*) FROM questions) * 100, 2) as percentage
FROM questions
GROUP BY category
ORDER BY COUNT(*) DESC;
