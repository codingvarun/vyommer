"""Alembic environment configuration for async migrations."""

import asyncio
from logging.config import fileConfig

from alembic import context
from sqlalchemy.ext.asyncio import create_async_engine

from app.config import settings

# Alembic Config object
config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Import models metadata for autogenerate support
from app.models import Base
import geoalchemy2

target_metadata = Base.metadata

def include_object(object, name, type_, reflected, compare_to):
    if type_ == "table":
        # Definitively ignore any table that isn't declared in our SQLAlchemy Base
        return name in target_metadata.tables
    return True

def render_item(type_, obj, autogen_context):
    """Apply custom rendering and auto-imports for geoalchemy2 types."""
    if type_ == 'type' and isinstance(obj, geoalchemy2.types.Geometry):
        # Force Alembic to add this import to the top of the generated script
        autogen_context.imports.add("import geoalchemy2")
        return f"geoalchemy2.types.{repr(obj)}"
    return False

def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode."""
    url = settings.database_url
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        include_object=include_object,
        user_module_prefix="sa.",
        render_item=render_item,
    )

    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection) -> None:
    """Run migrations with a given connection."""
    context.configure(
        connection=connection, 
        target_metadata=target_metadata,
        include_object=include_object,
        user_module_prefix="sa.",
        render_item=render_item,
    )
    with context.begin_transaction():
        context.run_migrations()


async def run_migrations_online() -> None:
    """Run migrations in 'online' mode with async engine."""
    connectable = create_async_engine(settings.database_url)

    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)

    await connectable.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    asyncio.run(run_migrations_online())
