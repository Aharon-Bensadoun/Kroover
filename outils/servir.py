"""Sert jeu/dist avec des règles aussi strictes que celles d'un artifact. python outils/servir.py port"""
import http.server,sys,os
os.chdir(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),"jeu","dist"))
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(s): s.send_header("Content-Security-Policy","default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; media-src 'self' blob: data:"); super().end_headers()
    def log_message(s,*a): pass
class S(http.server.ThreadingHTTPServer): request_queue_size=128
S(("127.0.0.1",int(sys.argv[1])),H).serve_forever()
