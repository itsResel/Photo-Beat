"""
Fotobox – R2-Verbindungstest
Lädt eine kleine Testdatei in den Bucket, listet sie auf und erzeugt einen Link,
der 10 Minuten gültig ist. Danach wird die Testdatei wieder gelöscht.

Einmalig installieren:   pip install boto3 python-dotenv
Starten (im Ordner mit der .env):   python r2_test.py
"""
import os
import sys
from datetime import datetime

try:
    import boto3
    from dotenv import load_dotenv
except ImportError:
    sys.exit("Bitte zuerst installieren:  pip install boto3 python-dotenv")

load_dotenv()

needed = ["R2_ENDPOINT", "R2_BUCKET", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"]
missing = [k for k in needed if not os.getenv(k)]
if missing:
    sys.exit("In der .env fehlt noch: " + ", ".join(missing))

s3 = boto3.client(
    "s3",
    endpoint_url=os.environ["R2_ENDPOINT"],
    aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
    aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
    region_name="auto",
)
bucket = os.environ["R2_BUCKET"]
key = "test/verbindungstest.txt"

try:
    text = f"Hallo von der Fotobox! {datetime.now():%d.%m.%Y %H:%M:%S}"
    s3.put_object(Bucket=bucket, Key=key, Body=text.encode("utf-8"), ContentType="text/plain; charset=utf-8")
    print("1. Hochladen: OK")

    found = s3.list_objects_v2(Bucket=bucket, Prefix="test/").get("KeyCount", 0)
    print(f"2. Auflisten: OK ({found} Datei(en) im Ordner test/)")

    url = s3.generate_presigned_url("get_object", Params={"Bucket": bucket, "Key": key}, ExpiresIn=600)
    print("3. Link (10 Minuten gültig), im Browser öffnen zum Prüfen:")
    print("   " + url)

    input("\nEnter drücken, um die Testdatei wieder zu löschen ... ")
    s3.delete_object(Bucket=bucket, Key=key)
    print("4. Testdatei gelöscht. Alles funktioniert!")
except Exception as e:
    print("\nFEHLER:", e)
    print("Prüfe in der .env: Endpoint mit .eu., Access Key und Secret ohne Leerzeichen.")
