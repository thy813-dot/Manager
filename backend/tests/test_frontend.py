from app import frontend


def test_spa_assets_and_api_routes(client, tmp_path, monkeypatch):
    dist = tmp_path / "dist"
    assets = dist / "assets"
    assets.mkdir(parents=True)
    (dist / "index.html").write_text("<html><body>SPA</body></html>", encoding="utf-8")
    (assets / "app.js").write_text("console.log('ok')", encoding="utf-8")
    monkeypatch.setattr(frontend, "FRONTEND_DIST", dist)

    spa = client.get("/equipment")
    assert spa.status_code == 200
    assert spa.text == "<html><body>SPA</body></html>"
    assert spa.headers["cache-control"] == "no-cache"
    assert spa.headers["x-frame-options"] == "DENY"
    assert "default-src 'self'" in spa.headers["content-security-policy"]
    assert spa.headers["strict-transport-security"] == "max-age=31536000"

    asset = client.get("/assets/app.js")
    assert asset.status_code == 200
    assert asset.text == "console.log('ok')"
    assert client.get("/assets/missing.js").status_code == 404
    assert client.get("/api/not-found").status_code == 404


def test_frontend_build_is_required(client, tmp_path, monkeypatch):
    monkeypatch.setattr(frontend, "FRONTEND_DIST", tmp_path / "missing")
    response = client.get("/")
    assert response.status_code == 503
