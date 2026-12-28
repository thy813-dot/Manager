from . import models
from .database import engine


def main() -> None:
    models.Base.metadata.create_all(bind=engine)
    print("Esquema do banco verificado e tabelas ausentes criadas.")


if __name__ == "__main__":
    main()
