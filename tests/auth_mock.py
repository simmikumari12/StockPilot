"""Run only with a test build pointing to the loopback stub described in START-HERE.md."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect
import json,os,time,base64
uid='11111111-1111-4111-8111-111111111111'
user=dict(id=uid,email='demo@example.com',role='authenticated',aud='authenticated',user_metadata={},app_metadata={},identities=[{'provider':'google'}])
def enc(d):
    return base64.urlsafe_b64encode(json.dumps(d).encode()).decode().strip('=')
jwt=enc({'alg':'HS256'})+'.'+enc(dict(sub=uid,exp=int(time.time())+3600))+'.ZmFrZQ'
session=dict(access_token=jwt,refresh_token='mock',expires_in=3600,user=user,token_type='bearer')
member=True
class Stub(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def serve(self):
    global member
    path=urlparse(self.path).path.split('/')[-1]
    if path=='authorize':
        self.send_response(302)
        self.send_header('Location','http://127.0.0.1:3090/auth/callback?code=fixture')
        self.end_headers()
        return
    body=json.loads(self.rfile.read(int(self.headers.get('Content-Length',0))) or '{}')
    if path=='user' and self.command=='PUT':
        user['user_metadata'].update(body.get('data',{}))
    if path=='otp' and self.command=='POST': assert body.get('create_user') is False
    data={'token':session,'verify':session,'user':user,'organization_members':[dict(organization_id=uid,role='owner',status='active')],'organizations':[dict(id=uid,name='Example Rentals')],'profiles':[],'organization_settings':[]}.get(path,[] if 'rest/v1' in self.path else {})
    if path=='organization_members' and not member:data=[]
    if path=='create_organization_with_owner':
        member=True
        data=uid
    if path=='signup':data=user
    if path=='token' and 'pkce' in self.path:data=dict(session,provider_token='mock-google')
    if 'object+json' in self.headers.get('Accept','') and isinstance(data,list):data=data[0] if data else {}
    invalid = path=='verify' and self.command=='POST' and body.get('token')!='123456'
    if invalid:data={'code':'otp_expired','message':'Invalid code'}
    self.send_response(403 if invalid else 200)
    self.send_header('Access-Control-Allow-Origin','http://127.0.0.1:3090')
    self.send_header('Access-Control-Allow-Methods','GET, POST, PUT, OPTIONS')
    self.send_header('Access-Control-Allow-Headers',self.headers.get('Access-Control-Request-Headers','*'))
    self.send_header('Content-Type','application/json')
    self.end_headers()
    self.wfile.write(json.dumps(data).encode())
 do_OPTIONS=do_GET=do_POST=do_PUT=serve
http=ThreadingHTTPServer(('127.0.0.1',5558),Stub)
Thread(target=http.serve_forever,daemon=True).start()
base='http://127.0.0.1:3090'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
 p=b.new_page()
 p.set_default_timeout(5500)
 errors=[]
 joins=[]
 def socket(ws):
    def receive(raw):
        if not isinstance(raw,str): return
        packet=json.loads(raw)
        if isinstance(packet,list):
            join,ref,topic,event,payload=packet
            if event=='phx_join':
                changes=payload['config']['postgres_changes']
                joins.append(len(changes))
                for i,x in enumerate(changes): x['id']=i+1
                ws.send(json.dumps([join,ref,topic,'phx_reply',dict(status='ok',response=dict(postgres_changes=changes))]))
            return
        if packet['event']=='phx_join':
            changes=packet['payload']['config']['postgres_changes']
            joins.append(len(changes))
            for i,x in enumerate(changes): x['id']=i+1
            ws.send(json.dumps(dict(topic=packet['topic'],event='phx_reply',ref=packet['ref'],payload=dict(status='ok',response=dict(postgres_changes=changes)))))
    ws.on_message(receive)
 p.route_web_socket('**/*',socket)
 p.on('pageerror',lambda err:errors.append(str(err)))
 p.on('response',lambda r:print(r.status,urlparse(r.url).path) if r.status>=400 else None)
 def go(path):
    p.goto(base+path)
    p.wait_for_timeout(450)
    print(p.url,p.locator('body').inner_text()[:75],errors)
 def click(name):
    p.get_by_role('button',name=name,exact=True).first.click()
 go('/properties')
 expect(p).to_have_url(base+'/login')
 go('/signup')
 p.fill('#name','Tester')
 p.fill('#signup-email',user['email'])
 p.fill('#signup-password','ExamplePass1')
 p.fill('#signup-confirm','ExamplePass2')
 click('Create account')
 expect(p.get_by_role('alert').first).to_contain_text('match')
 p.fill('#signup-confirm','ExamplePass1')
 click('Create account')
 expect(p.get_by_text('Check your email to verify',exact=False)).to_be_visible()
 go('/forgot-password')
 p.fill('input[type=email]',user['email'])
 click('Send reset link')
 expect(p.get_by_text('If an account exists',exact=False)).to_be_visible()
 go('/login')
 p.fill('#email',user['email'])
 click('Password')
 p.fill('#password','ExamplePass1')
 click('Sign in')
 expect(p).to_have_url(base+'/')
 p.wait_for_timeout(700)
 print(p.locator('body').inner_text()[:200],errors)
 go('/settings')
 p.fill('#account-password','ExamplePass2')
 p.fill('#account-password-confirm','ExamplePass2')
 click('Save password')
 expect(p.get_by_text('Your StockPilot password has been updated.')).to_be_visible()
 click('Sign out')
 expect(p).to_have_url(base+'/login')
 go('/anomalies')
 expect(p).to_have_url(base+'/login')
 member=False
 p.fill('#email',user['email'])
 click('Email me a sign-in code')
 p.locator('input[autocomplete=one-time-code]').fill('999999')
 click('Verify code')
 expect(p.get_by_text('Code invalid or expired.',exact=False)).to_be_visible()
 expect(p).to_have_url(base+'/login')
 p.locator('input[autocomplete=one-time-code]').fill('123456')
 click('Verify code')
 expect(p).to_have_url(base+'/onboarding')
 p.fill('#profile-name','Demo User')
 p.fill('#org-name','Example Rentals')
 click('Continue to StockPilot')
 expect(p).to_have_url(base+'/')
 go('/forecasting')
 go('/reset-password')
 p.fill('#new-password','ExamplePass4')
 p.fill('#confirm-password','ExamplePass4')
 click('Update password')
 expect(p).to_have_url(base+'/login?message=password_updated')
 # A separate first-time Google profile, followed by a repeat visit.
 user['user_metadata'].clear()
 click('Continue with Google')
 expect(p).to_have_url(base+'/auth/setup')
 p.fill('#account-password','ExamplePass5')
 p.fill('#account-password-confirm','ExamplePass6')
 click('Save and continue')
 expect(p.get_by_role('alert').first).to_contain_text('match')
 p.fill('#account-password-confirm','ExamplePass5')
 click('Save and continue')
 expect(p).to_have_url(base+'/')
 assert user['user_metadata'].get('stockpilot_password_set')
 go('/settings')
 click('Sign out')
 expect(p).to_have_url(base+'/login')
 click('Continue with Google')
 expect(p).to_have_url(base+'/')
 p.wait_for_timeout(1000)
 assert joins and all(count == 6 for count in joins), joins
 print('Realtime joins',joins)
 assert not errors,errors
 print('PASS')
