import {useEffect,useRef} from 'react';
import type {SensorView} from '../sensing/types';
import PulseMonitor from './PulseMonitor';
import {useCameraDevices} from './useCameraDevices';

export default function CameraPanel({sensor,stream,onStart,onStop,onDevice,desktop,deviceId,onReadyStart,readyLabel='Start the game →'}:{sensor:SensorView;stream:MediaStream|null;onStart:()=>void;onStop:()=>void;onDevice:(id:string)=>void;desktop:boolean;deviceId:string;onReadyStart?:()=>void;readyLabel?:string}){
 const canCapture=desktop||typeof navigator!=='undefined'&&!!navigator.mediaDevices?.getUserMedia;
 const video=useRef<HTMLVideoElement>(null);
 const devices=useCameraDevices(stream);
 useEffect(()=>{const element=video.current;if(element){element.srcObject=stream;if(stream)void element.play().catch(()=>{});}return()=>{if(element)element.srcObject=null}},[stream]);
 const active=!!stream,d=sensor.diagnostics;
 const warming=active&&!!d&&d.warmupRemainingSeconds>0;
 return <section className="camera-calibration" aria-label="Personal camera and pulse calibration">
  <div className="camera-preview"><video ref={video} autoPlay muted playsInline aria-label="Your local mirrored webcam preview"/>
   {!active&&<div className="preview-empty"><span>◎</span><p>{canCapture?'Camera off':'Camera unavailable'}</p><small>{canCapture?'Turn it on below, then get your face and upper chest in frame.':'Allow webcam access in your browser and try again.'}</small></div>}
   {active&&<svg className="body-guide" viewBox="0 0 400 225" aria-hidden="true"><ellipse cx="200" cy="66" rx="34" ry="43"/><path d="M170 109L158 126Q109 132 100 162L87 215M230 109L242 126Q291 132 300 162L313 215M111 164H289"/><text x="200" y="199">FACE + UPPER CHEST IN FRAME</text></svg>}
   <span className="preview-label">{active?'CAMERA ON · NOT RECORDED':'CAMERA OFF'}</span>
  </div>
  <label className="camera-device">Camera<select aria-label="Camera device" value={deviceId} onChange={e=>onDevice(e.target.value)}><option value="">System default camera</option>{devices.map((d,i)=><option key={d.deviceId||i} value={d.deviceId}>{d.label||`Camera ${i+1}`}</option>)}</select></label>
  {active&&<p className="small muted">If you switch cameras, press Start over to use the new one.</p>}
  <p className="framing-instruction">Sit back so your face, shoulders and upper chest are in frame. Keep still, with steady light on your face.</p>
  <div className="calibration-readout"><b>{sensor.source==='presage'?(warming?'WARMING UP':sensor.status.toUpperCase()):'OFF'}</b><span>{Math.floor(sensor.acceptedSeconds)} / 30 seconds</span></div>
  <progress aria-label="Pulse baseline calibration" max="30" value={sensor.source==='presage'?sensor.acceptedSeconds:0}/>
  {warming&&<p className="warmup-progress">Warming up, {Math.ceil(d!.warmupRemainingSeconds)} seconds left</p>}
  <p className="camera-guidance" role="status">{sensor.source==='presage'?(d?.blocker||sensor.hint):'This takes 12 seconds to warm up, then 30 to learn your resting pulse. It pauses if it loses sight of you.'}</p>
  <div className="button-row"><button disabled={!canCapture||sensor.status==='starting'} onClick={onStart}>{active?'Start over':'Turn on my camera'}</button><button disabled={!active&&sensor.source!=='presage'} onClick={onStop}>Turn off</button></div>
  {sensor.source==='presage'&&sensor.baselineBpm!==null&&sensor.acceptedSeconds>=30&&<div className="calibration-ready" role="status"><strong>Ready</strong><p>It knows your resting pulse now. The camera stays on while you play.</p>{onReadyStart&&<button className="primary" onClick={onReadyStart}>{readyLabel}</button>}</div>}
  {active&&(sensor.baselineBpm===null||sensor.acceptedSeconds<30)&&<p className="small muted">You can adjust how you’re sitting while this runs.</p>}
  <PulseMonitor sensor={sensor}/>
  {d&&sensor.source==='presage'&&<details className="capture-details"><summary>Capture details</summary><dl className="vitals-details"><div><dt>Camera / processing</dt><dd>{d.captureState} / {d.processingStatus}</dd></div><div><dt>Frames accepted / rejected</dt><dd>{d.framesSentThrough} / {d.framesRejected}</dd></div><div><dt>Frame rate</dt><dd>{d.frameRate===null?'Waiting':`${d.frameRate.toFixed(1)} FPS`}</dd></div><div><dt>Pulse / breathing samples</dt><dd>{d.pulseSamples} / {d.breathingSamples}</dd></div><div><dt>Capture guidance</dt><dd>{d.validationHint||'Waiting for validation'}</dd></div></dl></details>}
  <p className="small muted">No video is saved. Turn off stops the camera straight away.</p>
 </section>
}
