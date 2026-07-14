def test_signup_successful(client):
    response = client.post(
        "/api/auth/signup",
        json={"email": "test@example.com", "password": "TestPassword123!", "full_name": "Test User"}
    )
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "test@example.com"
    assert data["full_name"] == "Test User"
    assert "id" in data
    assert data["is_active"] is True
    assert data["is_verified"] is False

def test_signup_duplicate_email(client):
    # First signup
    client.post(
        "/api/auth/signup",
        json={"email": "test@example.com", "password": "TestPassword123!", "full_name": "Test User"}
    )
    # Second signup with same email
    response = client.post(
        "/api/auth/signup",
        json={"email": "test@example.com", "password": "DifferentPass123!", "full_name": "Second User"}
    )
    assert response.status_code == 400
    assert "email already exists" in response.json()["detail"].lower()

def test_login_successful(client):
    # Register user
    client.post(
        "/api/auth/signup",
        json={"email": "test@example.com", "password": "TestPassword123!", "full_name": "Test User"}
    )
    # Perform login
    response = client.post(
        "/api/auth/login",
        json={"email": "test@example.com", "password": "TestPassword123!"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"

def test_login_invalid_credentials(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "nonexistent@example.com", "password": "WrongPassword!"}
    )
    assert response.status_code == 401
    assert "incorrect email or password" in response.json()["detail"].lower()
