"""Require one diary record per account and date."""

from alembic import op
import sqlalchemy as sa

revision = "0002_unique_record_date"
down_revision = "0001_initial_schema"
branch_labels = None
depends_on = None


def upgrade() -> None:
    connection = op.get_bind()
    duplicates = connection.execute(sa.text(
        "SELECT count(*) FROM (SELECT user_id, record_date FROM diary_records "
        "GROUP BY user_id, record_date HAVING count(*) > 1) AS duplicates"
    )).scalar_one()
    if duplicates:
        raise RuntimeError(f"동일 날짜에 중복된 기록이 {duplicates}개 그룹 있습니다. 기록을 보존하고 정리한 뒤 다시 실행하세요.")
    with op.batch_alter_table("diary_records") as batch:
        batch.create_unique_constraint("uq_diary_user_record_date", ["user_id", "record_date"])


def downgrade() -> None:
    with op.batch_alter_table("diary_records") as batch:
        batch.drop_constraint("uq_diary_user_record_date", type_="unique")
