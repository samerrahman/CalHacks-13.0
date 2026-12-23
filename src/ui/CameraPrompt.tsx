import CameraPanel from './CameraPanel';
import type {SensorView} from '../sensing/types';

/** First-start request (once per session): why Presage wants the webcam, then either the real calibration
 * panel or neutral play. Declining stops any capture this prompt started before the game begins. */
export default function CameraPrompt({sensor,stream,desktop,deviceId,onDevice,enabled,onEnable,onStop,onDecline,onStart,onBack}:{sensor:SensorView;stream:MediaStream|null;desktop:boolean;deviceId:string;onDevice:(id:string)=>void;enabled:boolean;onEnable:()=>void;onStop:()=>void;onDecline:()=>void;onStart:()=>void;onBack:()=>void}){
 const canCapture=desktop||typeof navigator!=='undefined'&&!!navigator.mediaDevices?.getUserMedia;
 const calibrated=sensor.source==='presage'&&sensor.baselineBpm!==null&&sensor.acceptedSeconds>=30;
 return <div className="modal-shade camera-prompt-shade" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();onBack()}}}><section className="modal camera-modal camera-prompt" role="dialog" aria-modal="true" aria-label="Enable your camera">
  <button className="text-button" onClick={onBack}>← Back</button>
  <h2>It can hear your heart.</h2>
  <p className="camera-prompt-why">With your camera on, HUSH reads your pulse and breathing using Presage. Panic makes the heartbeat and breathing puzzles harder. Staying calm helps you lose it. First it needs about 45 seconds to learn your resting pulse.</p>
  {!enabled&&<><div className="setup-actions camera-prompt-actions">
   <button className="primary" autoFocus={canCapture} disabled={!canCapture} onClick={onEnable}>Turn on my camera</button>
   <button className="camera-decline" autoFocus={!canCapture} onClick={onDecline}>Play without my camera</button>
  </div>
  {!canCapture&&<p className="small camera-prompt-note">This browser can’t use a webcam, so you’ll play without one.</p>}
  <p className="small muted">No video is recorded, and none leaves this computer unless you choose to share it with a friend. When the run ends you can see your pulse and breathing charted against the scares. The ◎ button turns the camera off at any time.</p></>}
  {enabled&&<><div className="setup-actions camera-prompt-actions split">
    <button className="primary" disabled={!calibrated} onClick={onStart}>{calibrated?'Start the game →':`Reading your resting pulse (${Math.floor(sensor.acceptedSeconds)} / 30s)…`}</button>
    <button className="camera-decline" onClick={onDecline}>Play without my camera</button>
   </div>
   <CameraPanel sensor={sensor} stream={stream} desktop={canCapture} deviceId={deviceId} onDevice={onDevice} onStart={onEnable} onStop={onStop} onReadyStart={onStart}/></>}
 </section></div>;
}
