(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const TASK_KEY = "daymark.v2.tasks";
  const SETTINGS_KEY = "daymark.v2.settings";
  const state = {
    tasks: [], view: "home", filter: "all", editingId: null,
    month: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    selectedDate: isoDate(new Date()),
    theme: "light", language: "en"
  };
  function isoDate(date) {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  }
  function localDay(offset=0) { const d = new Date(); d.setDate(d.getDate()+offset); return isoDate(d); }
  function load() {
    try { const data = JSON.parse(localStorage.getItem(TASK_KEY) || "[]"); state.tasks = Array.isArray(data) ? data.filter(t => t && typeof t.title === "string") : []; } catch { state.tasks=[]; }
    try { const s=JSON.parse(localStorage.getItem(SETTINGS_KEY)||"{}"); state.theme=s.theme==="dark"?"dark":"light"; state.language=s.language==="bn"?"bn":"en"; } catch {}
  }
  function save() { localStorage.setItem(TASK_KEY, JSON.stringify(state.tasks)); }
  function saveSettings() { localStorage.setItem(SETTINGS_KEY, JSON.stringify({theme:state.theme,language:state.language})); }
  function toast(message) { const el=$("toast"); el.textContent=message; el.classList.remove("hidden"); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.add("hidden"),2400); }
  function escapeHtml(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function dateLabel(value) { if(!value)return "No due date"; if(value===localDay())return "Today"; if(value===localDay(1))return "Tomorrow"; return new Date(value+"T00:00").toLocaleDateString(undefined,{day:"numeric",month:"short"}); }
  function openCount() { return state.tasks.filter(t=>!t.done).length; }
  function completedCount() { return state.tasks.filter(t=>t.done).length; }
  function updateTheme() { document.documentElement.dataset.theme=state.theme; $("themeSelect").value=state.theme; }
  function setView(view) {
    state.view=view;
    document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));
    const page=$("page-"+view); if(page)page.classList.remove("hidden");
    document.querySelectorAll(".nav-item[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
    const labels={home:"Overview",tasks:"My tasks",calendar:"Calendar",insights:"Insights",settings:"Settings"};
    $("crumb").textContent=labels[view]||view.replace("project:","");
    render();
    $("sidebar").classList.remove("open");
  }
  function taskMarkup(task) {
    const due = task.due ? dateLabel(task.due)+(task.time?" · "+task.time:"") : "No due date";
    return `<div class="task-row ${task.done?"completed":""}" data-id="${escapeHtml(task.id)}">
      <input class="task-check" type="checkbox" aria-label="Complete task" ${task.done?"checked":""}>
      <div><div class="task-name">${escapeHtml(task.title)}</div><div class="task-meta"><span>${escapeHtml(due)}</span><span class="priority ${escapeHtml(task.priority||"medium")}">${escapeHtml((task.priority||"medium").toUpperCase())}</span>${task.project?`<span>${escapeHtml(task.project)}</span>`:""}</div>${task.notes?`<div class="task-meta">${escapeHtml(task.notes)}</div>`:""}</div>
      <div class="task-actions"><button data-action="edit" aria-label="Edit task">Edit</button><button data-action="delete" aria-label="Delete task">×</button></div></div>`;
  }
  function bindTaskList(container) {
    container.querySelectorAll(".task-row").forEach(row=>{
      const id=row.dataset.id;
      row.querySelector(".task-check").addEventListener("change",e=>{updateTask(id,{done:e.target.checked,completedAt:e.target.checked?Date.now():null});});
      row.querySelector('[data-action="edit"]').addEventListener("click",()=>showTaskModal(id));
      row.querySelector('[data-action="delete"]').addEventListener("click",()=>{state.tasks=state.tasks.filter(t=>t.id!==id);save();render();toast("Task deleted");});
    });
  }
  function renderTaskList(target, tasks, empty="No tasks here yet.") {
    target.innerHTML=tasks.length?tasks.map(taskMarkup).join(""):`<div class="empty-state">${empty}</div>`;
    bindTaskList(target);
  }
  function renderHome() {
    const total=state.tasks.length, done=completedCount(), open=total-done, rate=total?Math.round(done/total*100):0;
    $("totalStat").textContent=total; $("doneStat").textContent=done; $("openStat").textContent=open; $("rateStat").textContent=rate+"%"; $("rateBar").style.width=rate+"%";
    $("navOpenCount").textContent=open;
    const today=state.tasks.filter(t=>t.due===localDay()&&!t.done);
    const priority=[...state.tasks].filter(t=>!t.done).sort((a,b)=>({high:0,medium:1,low:2}[a.priority||"medium"]-{high:0,medium:1,low:2}[b.priority||"medium"])).slice(0,5);
    renderTaskList($("priorityList"),priority,"Nothing urgent. Add a task when you’re ready.");
    const todayDone=state.tasks.filter(t=>t.due===localDay()&&t.done).length, todayTotal=today.length+todayDone, pct=todayTotal?Math.round(todayDone/todayTotal*100):0;
    $("focusRing").style.background=`conic-gradient(var(--accent) ${pct*3.6}deg,var(--line) 0deg)`;
    $("focusPercent").textContent=pct+"%";
    $("focusCaption").textContent=todayTotal?`${todayDone} of ${todayTotal} tasks completed today.`:"Start with one small task.";
    $("todayLabel").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"}).toUpperCase();
  }
  function filteredTasks() {
    let list=[...state.tasks], q=$("searchInput").value.trim().toLowerCase();
    if(state.filter==="today")list=list.filter(t=>t.due===localDay());
    if(state.filter==="upcoming")list=list.filter(t=>t.due>localDay()&&!t.done);
    if(state.filter==="completed")list=list.filter(t=>t.done);
    if(state.view.startsWith("project:"))list=list.filter(t=>t.project===state.view.slice(8));
    if(q)list=list.filter(t=>(t.title+" "+(t.notes||"")+" "+(t.project||"")).toLowerCase().includes(q));
    const sort=$("sortSelect").value;
    list.sort((a,b)=>sort==="priority"?({high:0,medium:1,low:2}[a.priority||"medium"]-{high:0,medium:1,low:2}[b.priority||"medium"]):sort==="new"?(b.created||0)-(a.created||0):(a.due||"9999").localeCompare(b.due||"9999"));
    return list;
  }
  function renderTasks() { document.querySelectorAll("#taskFilters button").forEach(b=>b.classList.toggle("selected",b.dataset.filter===state.filter)); renderTaskList($("allTasksList"),filteredTasks()); }
  function renderProjects() {
    const projects=[...new Set(state.tasks.map(t=>t.project).filter(Boolean))].sort();
    $("projectNav").innerHTML=projects.map(p=>`<button class="nav-item ${state.view==="project:"+p?"active":""}" data-project="${escapeHtml(p)}"><i class="project-dot"></i>${escapeHtml(p)}</button>`).join("");
    $("projectOptions").innerHTML=projects.map(p=>`<option value="${escapeHtml(p)}">`).join("");
    $("projectNav").querySelectorAll("[data-project]").forEach(b=>b.addEventListener("click",()=>{state.view="project:"+b.dataset.project;setView("tasks");}));
  }
  function renderCalendar() {
    const y=state.month.getFullYear(),m=state.month.getMonth();
    $("monthTitle").textContent=state.month.toLocaleDateString(undefined,{month:"long",year:"numeric"});
    const first=new Date(y,m,1), start=(first.getDay()+6)%7, days=new Date(y,m+1,0).getDate();
    const names=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
    let html=names.map(n=>`<div class="calendar-day-name">${n}</div>`).join("");
    for(let i=0;i<42;i++){const num=i-start+1, valid=num>0&&num<=days, date=valid?isoDate(new Date(y,m,num)):""; const count=valid?state.tasks.filter(t=>t.due===date&&!t.done).length:0;
      html+=`<button class="calendar-day ${valid?"":"muted-day"} ${date===state.selectedDate?"selected":""} ${date===localDay()?"today-day":""}" ${valid?`data-date="${date}"`:"disabled"}><span class="day-num">${valid?num:""}</span>${count?`<span class="day-dots">${"<i></i>".repeat(Math.min(count,3))}</span>`:""}</button>`;
    }
    $("calendarGrid").innerHTML=html;
    $("calendarGrid").querySelectorAll("[data-date]").forEach(b=>b.addEventListener("click",()=>{state.selectedDate=b.dataset.date;renderCalendar();}));
    $("selectedDateTitle").textContent=new Date(state.selectedDate+"T00:00").toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"});
    renderTaskList($("selectedDateTasks"),state.tasks.filter(t=>t.due===state.selectedDate),"No tasks scheduled for this day.");
  }
  function renderInsights() {
    const total=state.tasks.length,done=completedCount(),rate=total?Math.round(done/total*100):0;
    $("insightRate").textContent=rate+"%";$("insightBar").style.width=rate+"%";$("insightSummary").textContent=`${done} completed · ${total-done} remaining · ${total} total`;
    const groups=[["Completed",done],["In progress",total-done]];
    $("breakdown").innerHTML=groups.map(([name,n])=>`<div class="break-row"><span>${name}</span><div class="progress-track"><i style="width:${total?n/total*100:0}%"></i></div><strong>${n}</strong></div>`).join("");
    const dates=Array.from({length:7},(_,i)=>localDay(i-6));
    const values=dates.map(d=>state.tasks.filter(t=>t.done&&t.completedAt&&isoDate(new Date(t.completedAt))===d).length);
    const max=Math.max(1,...values);
    $("weekChart").innerHTML=dates.map((d,i)=>`<div class="week-col"><div class="week-bar-wrap"><i class="week-bar" style="height:${values[i]/max*100}%"></i></div><small>${new Date(d+"T00:00").toLocaleDateString(undefined,{weekday:"short"})}</small></div>`).join("");
  }
  function render() {
    renderProjects();
    if(state.view==="home")renderHome();
    if(state.view==="tasks")renderTasks();
    if(state.view==="calendar")renderCalendar();
    if(state.view==="insights")renderInsights();
    if(state.view.startsWith("project:"))renderTasks();
  }
  function showTaskModal(id=null) {
    state.editingId=id;
    const task=id?state.tasks.find(t=>t.id===id):null;
    $("modalTitle").textContent=task?"Edit task":"Create a task";
    $("taskTitle").value=task?.title||"";$("taskNotes").value=task?.notes||"";
    $("taskDue").value=task?.due||localDay();$("taskTime").value=task?.time||"";
    $("taskPriority").value=task?.priority||"medium";$("taskProject").value=task?.project||"";
    $("taskModal").classList.remove("hidden");$("taskTitle").focus();
  }
  function closeModal() { $("taskModal").classList.add("hidden");$("taskForm").reset();state.editingId=null; }
  function updateTask(id,patch) {state.tasks=state.tasks.map(t=>t.id===id?{...t,...patch}:t);save();render();}
  $("taskForm").addEventListener("submit",e=>{
    e.preventDefault();const title=$("taskTitle").value.trim();if(!title)return;
    const data={title,notes:$("taskNotes").value.trim(),due:$("taskDue").value,time:$("taskTime").value,priority:$("taskPriority").value,project:$("taskProject").value.trim()};
    if(state.editingId){updateTask(state.editingId,data);toast("Task updated");}
    else{state.tasks.unshift({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),...data,done:false,created:Date.now(),completedAt:null});save();toast("Task added");}
    closeModal();render();
  });
  function backup() {const blob=new Blob([JSON.stringify({app:"Daymark",version:2,tasks:state.tasks},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`daymark-backup-${localDay()}.json`;a.click();URL.revokeObjectURL(url);}
  async function restore(file) {try{const data=JSON.parse(await file.text());const incoming=Array.isArray(data)?data:data.tasks;if(!Array.isArray(incoming))throw new Error("Invalid");const valid=incoming.filter(t=>t&&typeof t.title==="string").map(t=>({...t,id:String(t.id||Date.now()+Math.random())}));state.tasks=valid;save();render();toast("Backup restored");}catch{toast("That backup file is not valid.");}}
  $("addTaskBtn").onclick=$("quickAddBtn").onclick=$("calendarAddBtn").onclick=()=>showTaskModal();
  $("closeModal").onclick=$("cancelModal").onclick=closeModal;
  $("taskModal").addEventListener("click",e=>{if(e.target===$("taskModal"))closeModal();});
  $("mobileMenu").onclick=()=>$("sidebar").classList.toggle("open");
  document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
  document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.goto)));
  document.querySelectorAll("#taskFilters button").forEach(b=>b.addEventListener("click",()=>{state.filter=b.dataset.filter;renderTasks();}));
  $("searchInput").addEventListener("input",renderTasks);$("sortSelect").addEventListener("change",renderTasks);
  $("prevMonth").onclick=()=>{state.month.setMonth(state.month.getMonth()-1);renderCalendar();};
  $("nextMonth").onclick=()=>{state.month.setMonth(state.month.getMonth()+1);renderCalendar();};
  $("themeBtn").onclick=()=>{state.theme=state.theme==="light"?"dark":"light";updateTheme();saveSettings();};
  $("themeSelect").onchange=e=>{state.theme=e.target.value;updateTheme();saveSettings();};
  $("languageSelect").onchange=e=>{state.language=e.target.value;saveSettings();toast(state.language==="bn"?"ভাষা সেটিং সংরক্ষিত":"Language preference saved");};
  $("langBtn").onclick=()=>{state.language=state.language==="en"?"bn":"en";$("languageSelect").value=state.language;saveSettings();toast(state.language==="bn"?"বাংলা ভাষা নির্বাচন করা হয়েছে":"English selected");};
  $("backupBtn").onclick=backup;$("restoreInput").onchange=e=>{if(e.target.files[0])restore(e.target.files[0]);e.target.value="";};
  $("addProjectBtn").onclick=()=>{const p=prompt("Project name:");if(p&&p.trim()){state.tasks.push({id:"project-"+Date.now(),title:"Project: "+p.trim(),project:p.trim(),priority:"low",due:"",done:true,created:Date.now(),completedAt:Date.now()});save();render();toast("Project added");}};
  load();updateTheme();$("languageSelect").value=state.language;render();
  if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
})();