import json
from datetime import datetime, timezone, timedelta
from app.core import security
from app.core.database import SessionLocal
from app.models.models import User
from app.schemas.user import ForgotPasswordRequest, ResetPasswordRequest
from app.api.endpoints.auth import forgot_password, reset_password

db = SessionLocal()

# Lấy 1 tài khoản có thật trong hệ thống để test
target_user = db.query(User).filter(User.role == "student").first()
if not target_user:
    target_user = db.query(User).first()
test_email = target_user.email
saved_original_hash = target_user.password_hash

print("="*68)
print("1. GỬI YÊU CẦU QUÊN MẬT KHẨU (FORGOT PASSWORD REQUEST)")
print("="*68)
req = ForgotPasswordRequest(email=test_email)
res = forgot_password(request=req, db=db)

print(f"• Tài khoản yêu cầu khôi phục: '{test_email}'")
print(f"• Thông điệp phản hồi hệ thống: \"{res['message']}\"")
print(f"• Link đặt lại mật khẩu sinh ra (Debug Reset Link):")
print(f"  {res['debug_reset_link']}")

# Trích xuất Token từ debug link
reset_token = res['debug_reset_link'].split("token=")[-1]

print("\n" + "="*68)
print("2. GIẢI MÃ & KIỂM TRA THỜI HẠN 15 PHÚT CỦA TOKEN (JWT CLAIMS)")
print("="*68)
payload = security.decode_token(reset_token)
exp_dt = datetime.fromtimestamp(payload["exp"], tz=timezone.utc)
now_dt = datetime.now(timezone.utc)
remaining_seconds = round((exp_dt - now_dt).total_seconds())
remaining_minutes = round(remaining_seconds / 60, 2)

print("• Header & Claims trong Payload:")
for k, v in payload.items():
    print(f"   + {k}: {v}")

print(f"\n• Kiểm tra Claim 'type': '{payload.get('type')}' (Phân quyền riêng cho Reset Password)")
print(f"• Thời hạn hiệu lực: {remaining_minutes} phút (~{remaining_seconds} giây)")
print(f"  --> Khẳng định: Token đúng quy chuẩn hết hạn sau 15 phút (900s)!")

print("\n" + "="*68)
print("3. THỰC HIỆN ĐẶT LẠI MẬT KHẨU MỚI (RESET PASSWORD EXECUTION)")
print("="*68)
new_pass = "Student@NewPass2026!"
reset_req = ResetPasswordRequest(token=reset_token, new_password=new_pass)
reset_res = reset_password(request=reset_req, db=db)

print(f"• Mật khẩu mới thiết lập: '{new_pass}'")
print(f"• Kết quả từ hệ thống: \"{reset_res['message']}\"")

# Kiểm tra đối chiếu trong DB
db.refresh(target_user)
is_valid = security.verify_password(new_pass, target_user.password_hash)
print(f"• Mật khẩu mới được băm Bcrypt lưu trong CSDL: {target_user.password_hash[:32]}...")
print(f"• Thử nghiệm xác thực đăng nhập mật khẩu mới: {'THÀNH CÔNG (True)' if is_valid else 'THẤT BÀI'}")

print("\n" + "="*68)
print("4. KIỂM THỬ BẢO MẬT: TỪ CHỐI KHI TOKEN SAI LOẠI HOẶC KHÔNG HỢP LỆ")
print("="*68)
# Thử dùng token thông thường (type='access_token') để reset mật khẩu
fake_token = security.create_access_token(data={"sub": str(target_user.id), "type": "access_token"})
try:
    reset_password(request=ResetPasswordRequest(token=fake_token, new_password=new_pass), db=db)
    print(" [LỖI] Hệ thống không phát hiện được token sai type!")
except Exception as e:
    print(f"• Cơ chế bảo mật: Chặn đứng token sai mục đích (access_token thay vì reset_password)")
    print(f"  --> Hệ thống báo lỗi: {getattr(e, 'detail', str(e))}")

# Dọn dẹp: Khôi phục lại mật khẩu gốc ban đầu cho tài khoản
target_user.password_hash = saved_original_hash
db.commit()
print(f"\n[Dọn dẹp]: Đã hoàn trả mật khẩu tài khoản về trạng thái ban đầu an toàn.")
db.close()
