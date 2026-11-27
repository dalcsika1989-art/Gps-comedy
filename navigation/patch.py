from pathlib import Path
p=Path("app/src/main/assets/index.html")
s=p.read_text()
assert "4.2 KILO" in s
s=s.replace("4.2 KILO","5.3 VOICE")
s=s.replace("Date.now()-lastWarning>45000","Date.now()-lastWarning>45000&&!window.navPriority?.()")
s=s.replace("window.nativeLocation=(lat,lon,accuracy,speed)=>","window.nativeLocation=(lat,lon,accuracy,speed,heading)=>").replace("latitude:lat,longitude:lon,accuracy,speed}})","latitude:lat,longitude:lon,accuracy,speed,heading}})")
s=s.replace("</head>","<link rel=\"stylesheet\" href=\"maplibre-gl.css\"></head>")
s=s.replace("</body>","<script src=\"maplibre-gl.js\"></script><script src=\"road-speed.js\"></script><script src=\"navigation.js\"></script></body>")
p.write_text(s)
p=Path("app/build.gradle")
s=p.read_text().replace("versionCode 42; versionName '4.2'","versionCode 53; versionName '5.3'")
assert "versionCode 53" in s
p.write_text(s)
p=Path("app/src/main/java/hu/gpscomedy/app/MainActivity.java")
s=p.read_text()
marker='    else if(cmd.startsWith("kilo:"))'
assert marker in s
s=s.replace(marker,'    else if(cmd.startsWith("navNet:"))navRequest(cmd.substring(7));\n'+marker)
method=r'''
 private void navRequest(String payload){
  try{
   JSONObject o=new JSONObject(payload);
   final String id=o.getString("id"),address=o.getString("url");
   if(!id.matches("[0-9]{1,12}")||address.length()>2500)return;
   java.net.URL u=new java.net.URL(address);
   boolean allowed="https".equals(u.getProtocol())&&u.getUserInfo()==null&&u.getPort()==-1&&
      (("photon.komoot.io".equals(u.getHost())&&"/api/".equals(u.getPath()))||
       ("routing.openstreetmap.de".equals(u.getHost())&&u.getPath().startsWith("/routed-car/route/v1/driving/"))||
       ("overpass-api.de".equals(u.getHost())&&"/api/interpreter".equals(u.getPath())));
   if(!allowed)return;
   new Thread(()->{
    java.net.HttpURLConnection c=null;
    try{
     c=(java.net.HttpURLConnection)u.openConnection();
     c.setConnectTimeout(12000);c.setReadTimeout(20000);c.setInstanceFollowRedirects(false);
     c.setRequestProperty("Accept","application/json");
     c.setRequestProperty("User-Agent","GPS-Comedy/5.3 Android personal navigation");
     int code=c.getResponseCode();
     if(code!=200){runOnUiThread(()->js("window.navNetDone("+JSONObject.quote(id)+","+code+",\"\")"));return;}
     java.io.ByteArrayOutputStream buf=new java.io.ByteArrayOutputStream();
     try(java.io.InputStream in=c.getInputStream()){byte[] b=new byte[8192];int n;while((n=in.read(b))!=-1){if(buf.size()+n>6*1024*1024)throw new java.io.IOException("Route too large");buf.write(b,0,n);}}
     String data=android.util.Base64.encodeToString(buf.toByteArray(),android.util.Base64.NO_WRAP);
     runOnUiThread(()->{for(int i=0;i<data.length();i+=32000)js("window.navNetPart("+JSONObject.quote(id)+","+JSONObject.quote(data.substring(i,Math.min(i+32000,data.length())))+")");js("window.navNetDone("+JSONObject.quote(id)+",200,\"\")");});
    }catch(Exception e){runOnUiThread(()->js("window.navNetDone("+JSONObject.quote(id)+",-1,\"Hálózati vagy útvonalszerver-hiba.\")"));}
    finally{if(c!=null)c.disconnect();}
   },"gps-navigation").start();
  }catch(Exception ignored){}
 }
'''
s=s.replace(" private TextToSpeech tts;",method+"\n private TextToSpeech tts;",1)
s=s.replace("js(String.format(Locale.US,\"window.nativeLocation && window.nativeLocation(%.7f,%.7f,%.2f,%s)\",l.getLatitude(),l.getLongitude(),l.getAccuracy(),speed));", "String bearing=l.hasBearing()&&Float.isFinite(l.getBearing())?String.format(Locale.US,\"%.2f\",l.getBearing()):\"null\";\n  js(String.format(Locale.US,\"window.nativeLocation && window.nativeLocation(%.7f,%.7f,%.2f,%s,%s)\",l.getLatitude(),l.getLongitude(),l.getAccuracy(),speed,bearing));")
s=s.replace("super.onStart();foreground=true;","super.onStart();foreground=true;if(requested&&fine())startGps();")
s=s.replace("foreground=false;requested=false;stopGps();","foreground=false;stopGps();")
s=s.replace("window.nativeStopped && window.nativeStopped()","window.navPaused && window.navPaused()")
p.write_text(s)
