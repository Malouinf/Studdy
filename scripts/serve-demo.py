from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):
  super().__init__(*args,directory=str(Path(__file__).resolve().parent.parent / "dist"),**kwargs)
 def end_headers(self):
  self.send_header('Permissions-Policy','camera=(), microphone=(), geolocation=()')
  self.send_header('Referrer-Policy','strict-origin-when-cross-origin')
  self.send_header('X-Content-Type-Options','nosniff')
  self.send_header('Cache-Control','no-store')
  super().end_headers()
 def list_directory(self,path):
  self.send_error(403)
  return None
ThreadingHTTPServer(('127.0.0.1',8090),Handler).serve_forever()
