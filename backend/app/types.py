from sqlalchemy import JSON, Uuid
from sqlalchemy.dialects.postgresql import JSONB

# Cross-dialect UUID: native uuid on Postgres, CHAR(32) elsewhere (e.g. sqlite in tests).
GUID = Uuid(as_uuid=True)

# JSONB on Postgres, generic JSON elsewhere.
JSONType = JSON().with_variant(JSONB, "postgresql")
