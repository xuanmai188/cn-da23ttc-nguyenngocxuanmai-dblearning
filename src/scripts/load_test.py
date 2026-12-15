"""
Kịch bản kiểm thử chịu tải Backend DB Learning (Mục 31).
Chạy: python scripts/load_test.py --users 20 --requests 100
"""
import argparse
import base64
import concurrent.futures
import hashlib
import hmac
import json
import os
import statistics
import time
import urllib.request
import urllib.error


def load_secret_key() -> str:
    env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env")
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    if k.strip() == "SECRET_KEY":
                        return v.strip().strip('"').strip("'")
    return os.environ.get("SECRET_KEY", "")


def make_jwt(user_id: int, secret: str) -> str:
    def b64(b: bytes) -> str:
        return base64.urlsafe_b64encode(b).rstrip(b"=").decode("ascii")

    h = b64(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode())
    p = b64(json.dumps({"sub": str(user_id), "role": "student", "exp": int(time.time()) + 3600}, separators=(",", ":")).encode())
    sig = hmac.new(secret.encode(), f"{h}.{p}".encode(), hashlib.sha256).digest()
    return f"{h}.{p}.{b64(sig)}"


def run_single_request(url: str, token: str):
    start = time.perf_counter()
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {token}"})
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            resp.read()
            return resp.status, (time.perf_counter() - start) * 1000.0
    except urllib.error.HTTPError as e:
        return e.code, (time.perf_counter() - start) * 1000.0
    except Exception:
        return 0, (time.perf_counter() - start) * 1000.0


def main():
    parser = argparse.ArgumentParser(description="Load test DB Learning Backend")
    parser.add_argument("--base-url", default="http://localhost:8000")
    parser.add_argument("--users", type=int, default=20, help="Số người dùng đồng thời")
    parser.add_argument("--requests", type=int, default=100, help="Tổng số request kiểm thử")
    args = parser.parse_args()

    secret = load_secret_key()
    token = make_jwt(103, secret)
    endpoints = [
        "/api/system/health",
        "/api/learning/topics",
        "/api/recommendations",
        "/api/study-plan",
        "/api/gamification/me",
    ]

    urls = [f"{args.base_url}{endpoints[i % len(endpoints)]}" for i in range(args.requests)]
    t0 = time.perf_counter()
    results = []

    with concurrent.futures.ThreadPoolExecutor(max_workers=args.users) as ex:
        futs = [ex.submit(run_single_request, u, token) for u in urls]
        for fut in concurrent.futures.as_completed(futs):
            results.append(fut.result())

    total_time = time.perf_counter() - t0
    ok_count = sum(1 for code, _ in results if 200 <= code < 300)
    fail_count = len(results) - ok_count
    latencies = sorted(ms for _, ms in results)
    avg_ms = statistics.mean(latencies) if latencies else 0.0
    p95_ms = latencies[int(len(latencies) * 0.95) - 1] if latencies else 0.0
    max_ms = latencies[-1] if latencies else 0.0
    rps = len(results) / total_time if total_time > 0 else 0.0

    print("=" * 60)
    print(f"KET QUA KIEM THU CHIU TAI ({args.users} concurrent users, {args.requests} requests)")
    print("=" * 60)
    print(f"Tong thoi gian : {total_time:.2f} s")
    print(f"Thong luong    : {rps:.1f} req/s")
    print(f"Thanh cong     : {ok_count}/{len(results)} ({(ok_count/len(results))*100:.1f}%)")
    print(f"Loi            : {fail_count}")
    print(f"Do tre TB      : {avg_ms:.1f} ms")
    print(f"Do tre P95     : {p95_ms:.1f} ms")
    print(f"Do tre Max     : {max_ms:.1f} ms")
    print("=" * 60)


if __name__ == "__main__":
    main()
