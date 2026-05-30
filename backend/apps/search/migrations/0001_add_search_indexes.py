"""
GIN indexes for Postgres FTS over Project, KnowledgePage, Document.

Raw SQL because Django's ORM doesn't (yet) emit immutable expression
indexes for SearchVector across multiple columns cleanly. RunSQL with
explicit reverse_sql keeps `migrate --backwards` clean.
"""

from django.db import migrations


SQL_UP = [
    """
    CREATE INDEX IF NOT EXISTS projects_search_gin
    ON projects_project USING GIN (
        to_tsvector('english',
            coalesce(name, '') || ' ' || coalesce(description, ''))
    );
    """,
    """
    CREATE INDEX IF NOT EXISTS knowledge_search_gin
    ON knowledge_knowledgepage USING GIN (
        to_tsvector('english',
            coalesce(title, '') || ' ' || coalesce(summary, ''))
    );
    """,
    """
    CREATE INDEX IF NOT EXISTS documents_search_gin
    ON documents_document USING GIN (
        to_tsvector('english',
            coalesce(title, '') || ' ' || coalesce(summary, ''))
    );
    """,
]

SQL_DOWN = [
    "DROP INDEX IF EXISTS projects_search_gin;",
    "DROP INDEX IF EXISTS knowledge_search_gin;",
    "DROP INDEX IF EXISTS documents_search_gin;",
]


class Migration(migrations.Migration):
    dependencies = [
        # The search app has no models, so no internal dep needed,
        # but the index targets tables owned by the three apps:
        ("projects", "0001_initial"),
        ("knowledge", "0001_initial"),
        ("documents", "0001_initial"),
    ]

    operations = [
        migrations.RunSQL(sql=up, reverse_sql=down)
        for up, down in zip(SQL_UP, SQL_DOWN)
    ]
