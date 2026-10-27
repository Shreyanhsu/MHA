-- ============================================================================
-- MIGRATION 002: Create research_releases
-- ============================================================================
-- Stores approved, versioned, aggregate-only research results published by the
-- separate phd-ml-research project and served read-only by the MHA
-- administrator-protected Research API:
--   GET /admin/research/latest
--   GET /admin/research/versions
--   GET /admin/research/versions/{release_id}
--
-- Contract alignment with backend/services/research_service.py
--   table    : research_releases
--   columns  : release_id, publication_status, is_active, published_at,
--              payload_sha256, payload
--   filter   : publication_status = 'published'  (APPROVED_PUBLICATION_STATUS)
--   active   : is_active = true, newest by published_at
--
-- Scope rules for this migration:
--   * additive only: creates one new table plus its indexes, RLS policies and an
--     explicit service_role read grant;
--   * does not alter any existing table, column, constraint or policy;
--   * stores AGGREGATE results only — no participant/student records, no raw
--     answers, no row-level predictions and no real research payloads.
--
-- payload_sha256 is NOT populated by this migration (no sample rows are
-- inserted). It is verified by the service only against the canonical
-- serialization documented in backend/services/research_service.py
-- (UTF-8, sorted keys, compact separators, lowercase hex sha256). The source
-- hash is provenance metadata and is not verified by the service.
-- ============================================================================


-- -------------------------------------------------
-- 1. TABLE
-- -------------------------------------------------
CREATE TABLE IF NOT EXISTS public.research_releases (
  id                      uuid        NOT NULL DEFAULT gen_random_uuid(),
  release_id              text        NOT NULL,
  schema_version          text        NOT NULL,
  display_label           text        NOT NULL,
  source_identifier       text,
  source_analysis_version text,
  source_hash             text        NOT NULL,
  payload_sha256          text        NOT NULL,
  payload                 jsonb       NOT NULL,
  validation_status       text        NOT NULL,
  publication_status      text        NOT NULL DEFAULT 'draft',
  is_active               boolean     NOT NULL DEFAULT false,
  published_at            timestamp with time zone,
  created_at              timestamp with time zone NOT NULL DEFAULT now(),
  updated_at              timestamp with time zone NOT NULL DEFAULT now(),

  CONSTRAINT research_releases_pkey
    PRIMARY KEY (id),

  -- Stable, human-meaningful version identifier used by the API routes.
  CONSTRAINT research_releases_release_id_key
    UNIQUE (release_id),

  -- The payload is a single aggregate JSON document (an object), never an array
  -- of rows.
  CONSTRAINT research_releases_payload_is_object
    CHECK (jsonb_typeof(payload) = 'object'),

  -- Must mirror ResearchValidationStatus in backend/schemas/research.py.
  CONSTRAINT research_releases_validation_status_check
    CHECK (validation_status = ANY (ARRAY[
      'validated'::text,
      'pending'::text,
      'conditional'::text,
      'excluded'::text,
      'conceptual'::text
    ])),

  -- Only 'published' rows are considered approved by the service; 'draft' and
  -- 'archived' rows must never be served.
  CONSTRAINT research_releases_publication_status_check
    CHECK (publication_status = ANY (ARRAY[
      'draft'::text,
      'published'::text,
      'archived'::text
    ])),

  -- The payload must carry a release-level validation status (the payload's
  -- release.validation_status is a required field of the contract).
  CONSTRAINT research_releases_payload_release_status_present
    CHECK ((payload #>> '{release,validation_status}') IS NOT NULL),

  -- Release-level consistency: the database column and the payload's
  -- release.validation_status must agree. Chart-level statuses are separate and
  -- are intentionally NOT compared here, so a validated release may still
  -- contain individual pending charts.
  CONSTRAINT research_releases_validation_status_matches_payload
    CHECK (validation_status = (payload #>> '{release,validation_status}')),

  -- The database release identifier must agree with the payload's.
  CONSTRAINT research_releases_release_id_matches_payload
    CHECK (release_id = (payload #>> '{release,release_id}')),

  -- Requirement: an active release must be published.
  CONSTRAINT research_releases_active_requires_published
    CHECK (NOT is_active OR publication_status = 'published'),

  -- Requirement: a published release must be overall-validated (this closes the
  -- "published but not validated" gap).
  CONSTRAINT research_releases_published_requires_validated
    CHECK (publication_status <> 'published' OR validation_status = 'validated'),

  -- A published release must carry a publication timestamp.
  CONSTRAINT research_releases_published_requires_timestamp
    CHECK (publication_status <> 'published' OR published_at IS NOT NULL),

  -- Stored payload-hash format (lowercase hex sha256) matches the canonical
  -- serialization documented in backend/services/research_service.py.
  CONSTRAINT research_releases_payload_sha256_format
    CHECK (payload_sha256 ~ '^[0-9a-f]{64}$')
);


-- -------------------------------------------------
-- 2. INDEXES
-- -------------------------------------------------
-- At most one active release may exist at any time (partial unique index).
CREATE UNIQUE INDEX IF NOT EXISTS research_releases_single_active_idx
  ON public.research_releases (is_active)
  WHERE is_active;

-- Latest-published lookups for GET /admin/research/latest and /versions.
CREATE INDEX IF NOT EXISTS research_releases_published_at_idx
  ON public.research_releases (published_at DESC)
  WHERE publication_status = 'published';


-- -------------------------------------------------
-- 3. ROW LEVEL SECURITY
-- -------------------------------------------------
-- The dashboard never reads this table directly. All access goes through the
-- backend, which uses the service_role key (RLS bypass) behind require_admin.
-- RLS is enabled and explicit RESTRICTIVE deny policies block anon and
-- authenticated roles, including any future permissive policy that might be
-- added later (restrictive policies are ANDed with permissive ones).
ALTER TABLE public.research_releases ENABLE ROW LEVEL SECURITY;

-- Explicit deny for anonymous (unauthenticated) callers.
DROP POLICY IF EXISTS research_releases_deny_anon ON public.research_releases;
CREATE POLICY research_releases_deny_anon
  ON public.research_releases
  AS RESTRICTIVE
  FOR ALL
  TO anon
  USING (false)
  WITH CHECK (false);

-- Explicit deny for authenticated (signed-in, non-service) callers.
DROP POLICY IF EXISTS research_releases_deny_authenticated ON public.research_releases;
CREATE POLICY research_releases_deny_authenticated
  ON public.research_releases
  AS RESTRICTIVE
  FOR ALL
  TO authenticated
  USING (false)
  WITH CHECK (false);

-- No permissive policy is granted to anon/authenticated on purpose: the only
-- intended read path is the service_role backend. No policy on any other table
-- is created, dropped or modified by this migration.


-- -------------------------------------------------
-- 4. SERVICE-ROLE PERMISSIONS
-- -------------------------------------------------
-- The backend reads this table exclusively through the Supabase service_role
-- client. These statements make that read path explicit rather than relying on
-- role default privileges. This migration grants read-only access (SELECT) and
-- does not revoke any privilege that may have been granted elsewhere, e.g. by
-- Supabase's own default privileges. GRANT is idempotent, so re-running this
-- migration has no additional effect.
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT ON TABLE public.research_releases TO service_role;


-- ============================================================================
-- VERIFICATION QUERIES (commented out; run manually after applying)
-- ============================================================================
-- 1) Table and columns exist with the expected types:
-- SELECT column_name, data_type, is_nullable
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'research_releases'
-- ORDER BY ordinal_position;
--
-- 2) Constraints and the active-release protection:
-- SELECT conname, pg_get_constraintdef(oid)
-- FROM pg_constraint
-- WHERE conrelid = 'public.research_releases'::regclass
-- ORDER BY conname;
--
-- 3) Partial unique index on is_active:
-- SELECT indexname, indexdef FROM pg_indexes
-- WHERE schemaname = 'public' AND tablename = 'research_releases'
-- ORDER BY indexname;
--
-- 4) RLS enabled and policies present (expect rowsecurity = true):
-- SELECT relname, relrowsecurity FROM pg_class
-- WHERE relname = 'research_releases';
-- SELECT polname, polcmd, polroles::regrole[], polpermissive
-- FROM pg_policy WHERE polrelid = 'public.research_releases'::regclass;
--
-- 5) Explicit service_role privileges (expect SELECT for service_role):
-- SELECT grantee, privilege_type
-- FROM information_schema.table_privileges
-- WHERE table_schema = 'public' AND table_name = 'research_releases'
-- ORDER BY grantee, privilege_type;
