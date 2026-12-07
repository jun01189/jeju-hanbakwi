"""운영 확인용 주소 /status. 배포한 뒤 "무엇이 연결됐고 무엇이 빠졌는지"를 한눈에 봅니다."""

from config import settings


def test_status_reports_what_is_connected(client, monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "test-key")
    body = client.get("/status").json()
    assert body["database"] == "ok"
    assert body["spots"] == 68
    assert body["ai"] == "ai"
    assert body["login"] == "off"  # 테스트에서는 Supabase 주소가 비어 있음
    assert body["photos"] == 55


def test_status_without_ai_key_says_rule(client):
    assert client.get("/status").json()["ai"] == "rule"


def test_status_never_shows_secret_values(client, monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "super-secret-key")
    monkeypatch.setattr(settings, "supabase_service_role_key", "another-secret")
    text = client.get("/status").text
    assert "super-secret-key" not in text and "another-secret" not in text


def test_status_survives_a_broken_database(client):
    import main
    from deps import get_optional_repo

    class BrokenRepo:
        def list_spots(self, **kwargs):
            raise RuntimeError("connection refused")

    main.app.dependency_overrides[get_optional_repo] = lambda: BrokenRepo()
    response = client.get("/status")
    assert response.status_code == 200  # 고장 났을 때 보려고 만든 주소라, 스스로는 죽지 않아야 합니다
    assert response.json()["database"] == "error"
    assert response.json()["spots"] is None


def test_status_says_error_when_database_settings_are_empty(client):
    """DB 주소 · 키가 비어 있으면 500 이 아니라 database: error 로 알려 줍니다(화면 아래 표시가 '서버 연결 안 됨'으로 오해하지 않게)."""
    import main
    from deps import get_optional_repo

    main.app.dependency_overrides.pop(get_optional_repo)  # 진짜 함수: conftest 가 Supabase 설정을 비워 둠 → None
    response = client.get("/status")
    assert response.status_code == 200 and response.json()["database"] == "error"


def test_status_tells_if_kakao_key_is_set(client, monkeypatch):
    """카카오 REST 키는 값이 아니라 있다/없다만 알려 줍니다."""
    from config import settings
    assert client.get("/status").json()["kakao"] == "off"
    monkeypatch.setattr(settings, "kakao_rest_api_key", "abc123secret")
    body = client.get("/status").json()
    assert body["kakao"] == "on" and "abc123secret" not in str(body)
    # 붙여 넣다 한글이 섞인 키는 쓸 수 없으니 off 로 알려 줍니다(실제로 운영에서 생긴 일)
    monkeypatch.setattr(settings, "kakao_rest_api_key", "값은abc123")
    assert client.get("/status").json()["kakao"] == "off"
