const $ = id => document.getElementById(id);

const DEMO_REPORTS = [
  {id: "NR-001", name:"Demo Citizen", type:"Pothole", priority:"Urgent", description:"Large pothole near a busy road.", location:"Nagpur, Maharashtra", status:"Pending", date:"Today"},
  {id: "NR-002", name:"Demo Citizen", type:"Waterlogging", priority:"Emergency", description:"Water accumulated on the road.", location:"Nagpur, Maharashtra", status:"In Progress", date:"Today"},
  {id: "NR-003", name:"Demo Citizen", type:"Garbage", priority:"Normal", description:"Garbage collection required.", location:"Nagpur, Maharashtra", status:"Resolved", date:"Yesterday"}
];

function getReports(){
  const saved = localStorage.getItem("nagpurRakshakReports");
  if(saved) return JSON.parse(saved);
  localStorage.setItem("nagpurRakshakReports", JSON.stringify(DEMO_REPORTS));
  return [...DEMO_REPORTS];
}
function saveReports(reports){ localStorage.setItem("nagpurRakshakReports", JSON.stringify(reports)); }

function showToast(text){
  const t=$("toast"); t.textContent=text; t.classList.add("show");
  setTimeout(()=>t.classList.remove("show"),2600);
}

function updateStats(){
  const r=getReports();
  const pending=r.filter(x=>x.status==="Pending").length;
  const progress=r.filter(x=>x.status==="In Progress").length;
  const resolved=r.filter(x=>x.status==="Resolved").length;
  $("statReports").textContent=r.length;
  $("statPending").textContent=pending;
  $("statResolved").textContent=resolved;
  $("dashTotal").textContent=r.length;
  $("dashPending").textContent=pending;
  $("dashProgress").textContent=progress;
  $("dashResolved").textContent=resolved;
}

function renderReports(){
  const filter=$("filterStatus").value;
  const list=$("reportsList");
  let reports=getReports().filter(r=>filter==="All" || r.status===filter);
  if(!reports.length){list.innerHTML="<p>No reports found.</p>"; return;}
  list.innerHTML=reports.map(r=>`
    <div class="report-item">
      <div>
        <h4>${escapeHtml(r.type)} <span class="status ${r.status.replace(" ","-")}">${r.status}</span></h4>
        <div class="report-meta"><b>${escapeHtml(r.id)}</b> • ${escapeHtml(r.name)} • ${escapeHtml(r.date)}</div>
        <p>${escapeHtml(r.description)}</p>
        <div class="report-meta">📍 ${escapeHtml(r.location)} • Priority: <b>${escapeHtml(r.priority)}</b></div>
      </div>
      <div class="report-actions">
        <select onchange="changeStatus('${r.id}',this.value)">
          ${["Pending","In Progress","Resolved"].map(s=>`<option ${s===r.status?"selected":""}>${s}</option>`).join("")}
        </select>
      </div>
    </div>`).join("");
}

window.changeStatus=function(id,status){
  const r=getReports();
  const item=r.find(x=>x.id===id);
  if(item){item.status=status;saveReports(r);renderReports();updateStats();showToast(`Report ${id} updated to ${status}`);}
};

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]));
}

$("locationBtn").addEventListener("click",()=>{
  if(!navigator.geolocation){ $("location").value="Geolocation not supported"; return; }
  $("location").value="Detecting location...";
  navigator.geolocation.getCurrentPosition(
    pos => {
      const lat=pos.coords.latitude.toFixed(5), lon=pos.coords.longitude.toFixed(5);
      $("location").value=`${lat}, ${lon}`;
      showToast("Location detected successfully.");
    },
    ()=>{ $("location").value="Location permission denied"; showToast("Please allow location access."); }
  );
});

$("photo").addEventListener("change",e=>{
  const file=e.target.files[0], box=$("preview");
  if(!file){box.classList.add("hidden");return;}
  const url=URL.createObjectURL(file);
  box.innerHTML=`<img src="${url}" alt="Selected issue photo">`;
  box.classList.remove("hidden");
});

$("analyzeBtn").addEventListener("click",()=>{
  const type=$("issueType").value;
  const desc=$("description").value.toLowerCase();
  if(!type){$("aiText").textContent="Please select an issue type first.";return;}
  let priority="Normal", severity="Low";
  if(type==="Pothole" || type==="Blocked Road" || type==="Traffic Issue"){priority="Urgent";severity="Medium";}
  if(type==="Waterlogging" || type==="Broken Streetlight" && desc.includes("danger")){priority="Emergency";severity="High";}
  if(desc.includes("accident")||desc.includes("danger")||desc.includes("deep")||desc.includes("flood")){priority="Emergency";severity="High";}
  $("priority").value=priority;
  $("aiText").textContent=`Demo AI assessment: ${type} detected. Severity: ${severity}. Suggested priority: ${priority}.`;
  showToast("AI analysis completed.");
});

$("reportForm").addEventListener("submit",e=>{
  e.preventDefault();
  const reports=getReports();
  const type=$("issueType").value;
  const id="NR-"+String(Date.now()).slice(-6);
  const item={
    id,name:$("name").value.trim(),type,priority:$("priority").value,
    description:$("description").value.trim(),
    location:$("location").value || "Location not provided",
    status:"Pending",date:new Date().toLocaleDateString("en-IN")
  };
  reports.unshift(item); saveReports(reports);
  e.target.reset(); $("location").value=""; $("aiText").textContent="Select an issue and click Analyze to get a demo AI assessment."; $("preview").classList.add("hidden");
  updateStats();renderReports();showToast(`Report submitted successfully: ${id}`);
  location.hash="dashboard";
});

$("filterStatus").addEventListener("change",renderReports);
$("clearData").addEventListener("click",()=>{
  if(confirm("Reset dashboard to demo reports?")){localStorage.removeItem("nagpurRakshakReports");updateStats();renderReports();showToast("Demo data reset.");}
});

function openChat(){ $("chatOverlay").classList.remove("hidden"); $("chatInput").focus(); }
function closeChat(){ $("chatOverlay").classList.add("hidden"); }
$("openChat").addEventListener("click",openChat); $("heroChat").addEventListener("click",openChat); $("closeChat").addEventListener("click",closeChat);

function botReply(text){
  const t=text.toLowerCase();
  if(t.includes("pothole")) return "To report a pothole, open Report Issue, select Pothole, add a photo, detect your location, describe the issue and submit it.";
  if(t.includes("water")||t.includes("flood")) return "For waterlogging, upload a clear photo and location. If there is immediate danger, use Emergency priority and contact emergency services.";
  if(t.includes("status")) return "You can track reports in the Authority Dashboard. Statuses are Pending, In Progress and Resolved.";
  if(t.includes("emergency")) return "For immediate emergencies, use the Emergency Contacts section. The demo provides 112, 100, 101 and 108.";
  return "I can help with civic reporting, potholes, waterlogging, blocked roads, report status and emergency guidance.";
}
function sendChat(){
  const input=$("chatInput"), text=input.value.trim(); if(!text)return;
  const box=$("messages");
  box.insertAdjacentHTML("beforeend",`<div class="user msg">${escapeHtml(text)}</div>`);
  input.value="";
  setTimeout(()=>{box.insertAdjacentHTML("beforeend",`<div class="bot msg">${escapeHtml(botReply(text))}</div>`);box.scrollTop=box.scrollHeight;},350);
}
$("sendChat").addEventListener("click",sendChat);
$("chatInput").addEventListener("keydown",e=>{if(e.key==="Enter")sendChat();});

$("menuBtn").addEventListener("click",()=>{const n=$("nav");n.style.display=n.style.display==="flex"?"none":"flex";});

updateStats(); renderReports();

const API_URL = "http://127.0.0.1:8000";

const reportForm = document.getElementById("reportForm");

if (reportForm) {
    reportForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = document.getElementById("name").value;
        const issueType = document.getElementById("issueType").value;
        const description = document.getElementById("description").value;
        const priority = document.getElementById("priority").value;

        const reportData = {
            name: name,
            issue_type: issueType,
            description: description,
            priority: priority,
            latitude: null,
            longitude: null
        };

        try {
            const response = await fetch(`${API_URL}/reports`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(reportData)
            });

            const result = await response.json();

            if (response.ok) {
                alert("✅ Report submitted successfully!");

                reportForm.reset();

                console.log("Report ID:", result.report_id);
            } else {
                alert("❌ Failed to submit report");
                console.error(result);
            }

        } catch (error) {
            console.error("Error:", error);
            alert(
                "❌ Backend se connection nahi ho raha. " +
                "Check karo ki FastAPI server running hai."
            );
        }
    });
}


