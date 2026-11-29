from app.core.security import create_access_token, decode_token, verify_password, get_password_hash
from app.schemas.user import UserCreate
from pydantic import ValidationError
from datetime import datetime, timezone

print("="*65)
print("1. KIỂM THỬ RÀNG BUỘC ĐỘ MẠNH MẬT KHẨU (PASSWORD STRENGTH VALIDATION)")
print("="*65)
test_cases = [
    ("123", "Mật khẩu ngắn < 8 ký tự"),
    ("admin12345", "Thiếu chữ hoa và ký tự đặc biệt"),
    ("Admin12345", "Thiếu ký tự đặc biệt"),
    ("Admin@2026", "Hợp lệ đầy đủ 4 tiêu chí")
]

for pwd, desc in test_cases:
    try:
        UserCreate(email="test@dblearning.vn", password=pwd, full_name="Test User")
        print(f" [HỢP LỆ] '{pwd}' -> {desc}: CHẤP NHẬN")
    except ValidationError as e:
        msg = e.errors()[0]['msg']
        print(f" [TỪ CHỐI] '{pwd}' ({desc}) -> Lỗi: {msg}")

print("\n" + "="*65)
print("2. KIỂM THỬ BĂM MẬT KHẨU BCRYPT (ONE-WAY HASHING)")
print("="*65)
raw_pass = "Admin@2026"
hashed = get_password_hash(raw_pass)
print("Mật khẩu văn bản thô (Plaintext):", raw_pass)
print("Chuỗi băm Bcrypt trong CSDL (Hash):", hashed)
print("Đặc điểm chuẩn Bcrypt: Bắt đầu bằng '$2b$', độ dài 60 ký tự")
print("Kiểm tra xác thực mật khẩu đúng verify_password():", verify_password(raw_pass, hashed))
print("Kiểm tra với mật khẩu sai 'WrongPass':", verify_password("WrongPass", hashed))

print("\n" + "="*65)
print("3. KIỂM THỬ TOKEN JWT XÁC THỰC THỜI HẠN 24 GIỜ (1440 PHÚT)")
print("="*65)
token = create_access_token(data={"sub": "104", "email": "admin@dblearning.vn", "role": "admin"})
payload = decode_token(token)
exp_dt = datetime.fromtimestamp(payload["exp"], tz=timezone.utc)
now_dt = datetime.now(timezone.utc)
diff_hours = round((exp_dt - now_dt).total_seconds() / 3600, 2)

print("Mã Token JWT sinh ra (gửi về Client):")
print(token[:45] + "..." + token[-25:])
print("\nGiải mã Payload của Token (Claims):")
print(payload)
print(f"Thời gian sống của Token: {diff_hours} giờ (Cấu hình: ACCESS_TOKEN_EXPIRE_MINUTES = 1440)")

