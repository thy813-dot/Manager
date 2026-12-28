from pathlib import Path

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import FileResponse


FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"

router = APIRouter(include_in_schema=False)


def requested_file(full_path: str) -> Path | None:
    if not full_path:
        return None
    root = FRONTEND_DIST.resolve()
    candidate = (root / full_path).resolve()
    if not candidate.is_relative_to(root) or not candidate.is_file():
        return None
    return candidate


@router.get("/{full_path:path}")
def serve_frontend(full_path: str) -> FileResponse:
    if full_path == "api" or full_path.startswith("api/"):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not Found")

    index_file = FRONTEND_DIST / "index.html"
    if not index_file.is_file():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Frontend build not found. Run npm run build in frontend.",
        )

    file = requested_file(full_path)
    if file is not None:
        return FileResponse(file)

    if full_path == "assets" or full_path.startswith("assets/"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found"
        )
    if "." in full_path.rsplit("/", 1)[-1]:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="File not found"
        )

    response = FileResponse(index_file)
    response.headers["Cache-Control"] = "no-cache"
    return response
