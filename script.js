const bpmSlider=document.getElementById("bpm");
const bpmValue=document.getElementById("bpm-value");
let bpm=120;
bpmSlider.addEventListener("input",()=>{
    bpm=Number(bpmSlider.value);
    bpmValue.textContent=bpm;
});
const instruments=[
    {name:"Kick",sound:"kick",color:"#d46a61"},
    {name:"Snare",sound:"snare",color:"#d99258"},
    {name:"Hi-Hat",sound:"hihat",color:"#d6b85f"},
    {name:"Open Hat",sound:"openhat",color:"#91b66a"},
    {name:"Clap",sound:"clap",color:"#63b49c"},
    {name:"Tom",sound:"tom",color:"#6398c9"},
    {name:"Rim",sound:"rim",color:"#9982c5"},
    {name:"Crash",sound:"crash",color:"#c7799e"}
];
const steps=16;
const grid=document.getElementById("grid");
const stepNumbers=document.getElementById("step-numbers");
const pattern=[];
const volumes=new Array(instruments.length).fill(0.7);
const muted=new Array(instruments.length).fill(false);
for(let i=0; i<steps; i++){
    const number=document.createElement("div");
    number.classList.add("step-number");
    number.textContent=i+1;
    if(i%4===0){
        number.classList.add("beat-number");
    }
    stepNumbers.appendChild(number);
}
instruments.forEach((instrument,rowIndex)=>{
    const row=document.createElement("div");
    row.classList.add("instrument-row");
    const label=document.createElement("div");
    label.classList.add("instrument-name");
    label.textContent=instrument.name;
    label.style.color=instrument.color;
    const instrumentControls=document.createElement("div");
    instrumentControls.classList.add("instrument-controls");
    label.addEventListener("click",async()=>{
    await audioContext.resume();
    playSound(instrument.sound,audioContext.currentTime);
});
const volumeSlider=document.createElement("input");
    volumeSlider.type="range";
    volumeSlider.min=0;
    volumeSlider.max=100;
    volumeSlider.value=70;
    volumeSlider.classList.add("volume-slider");
    volumeSlider.style.accentColor=instrument.color;
    volumeSlider.setAttribute("aria-label",instrument.name+" volume");
    volumeSlider.addEventListener("input",()=>{
        volumes[rowIndex]=volumeSlider.value/100;
    });
    const muteButton=document.createElement("button");
    muteButton.textContent="M";
    muteButton.classList.add("mute-button");
    muteButton.addEventListener("click",()=>{
        muted[rowIndex]=!muted[rowIndex];
        muteButton.classList.toggle("muted",muted[rowIndex]);
        row.classList.toggle("muted-row",muted[rowIndex]);
    });
    instrumentControls.appendChild(label);
    instrumentControls.appendChild(volumeSlider);
    instrumentControls.appendChild(muteButton);
    row.appendChild(instrumentControls);
    pattern.push([]);
    for(let i=0;i<steps;i++){
        const button=document.createElement("button");
        button.classList.add("step");
        button.style.setProperty("--color",instrument.color);
        if(Math.floor(i/4)%2===1){
            button.classList.add("alternate");
        }
        pattern[rowIndex].push(false);
        button.setAttribute("aria-label", `${instrument.name} ${i+1}`);
        button.setAttribute("aria-pressed","false");
        button.addEventListener("click",()=>{
            pattern[rowIndex][i]=!pattern[rowIndex][i];
            button.classList.toggle("active",pattern[rowIndex][i]);
            button.setAttribute("aria-pressed",pattern[rowIndex][i]);
        });
        row.appendChild(button);
    }
    grid.appendChild(row)
})
const clearButton=document.getElementById("clear")
clearButton.addEventListener("click",()=>{
    pattern.forEach(row=>{
        row.fill(false);
    });
    document.querySelectorAll(".step").forEach(button=>{
        button.classList.remove("active");
        button.setAttribute("aria-pressed","false");
    });
});
const playButton=document.getElementById("play");
const stopButton=document.getElementById("stop");
const kitSelector=document.getElementById("kit");
const audioContext=new AudioContext();
const masterSlider=document.getElementById("master");
const masterValue=document.getElementById("master-value");
const masterGain=audioContext.createGain();
masterGain.gain.value=0.7;
masterGain.connect(audioContext.destination);
masterSlider.addEventListener("input", ()=>{
    masterGain.gain.value=masterSlider.value/100;
    masterValue.textContent=masterSlider.value+"%";
});
const soundBuffers={};
const activeSounds=new Set();
let isPlaying=false;
let currentStep=0;
let nextStepTime=0;
let timerID;
async function loadSounds(){
    const kits=["sub","club","studio"];
    for(const kit of kits){
        soundBuffers[kit]={};
        for(const instrument of instruments){
            const path=`sounds/${kit}/${instrument.sound}.wav`;
            const response=await fetch(path);
            if(!response.ok){
                throw new Error("Cannot load "+path);
            }
            const data=await response.arrayBuffer();
            const buffer=await audioContext.decodeAudioData(data);
            soundBuffers[kit][instrument.sound]=buffer;
        }
    }
    console.log("All sounds loaded")
}
playButton.disabled=true;
playButton.textContent="Loading...";
loadSounds().then(()=>{
    playButton.disabled=false;
    playButton.textContent="▶ Play";
}).catch(error=>{
    console.error(error);
    playButton.textContent="Loading error";
});
function playSound(sound,time){
    const kit=kitSelector.value;
    const buffer=soundBuffers[kit]?.[sound];
    if(!buffer) return;
    const index=instruments.findIndex(instrument=>instrument.sound===sound);
    if(muted[index]) return;
    const source=audioContext.createBufferSource();
    const gain=audioContext.createGain();
    source.buffer=buffer;
    gain.gain.value=volumes[index]*0.7;
    source.connect(gain);
    gain.connect(masterGain);
    activeSounds.add(source);
    source.onended=()=>{
        activeSounds.delete(source);
    };
    source.start(time);
}
function playStep(step,time){
    instruments.forEach((instrument,rowIndex)=>{
        if(pattern[rowIndex][step]){
            playSound(instrument.sound,time);
        }
    });
}
const scheduledSteps=[];
function scheduler(){
    while(nextStepTime<audioContext.currentTime+0.1){
        playStep(currentStep,nextStepTime);
        scheduledSteps.push({
            step:currentStep,
            time:nextStepTime
        });
        const stepDuration=60/bpm/4;
        nextStepTime+=stepDuration;
        currentStep=(currentStep+1)%steps;
    }
}
playButton.addEventListener("click",async()=>{
    if(isPlaying) return;
    await audioContext.resume();
    if(isPlaying) return;
    isPlaying=true;
    currentStep=0;
    nextStepTime=audioContext.currentTime;
    scheduler();
    timerID=setInterval(scheduler,25);
    playButton.textContent="Playing...";
    playButton.classList.add("playing");
});
stopButton.addEventListener("click", ()=>{
    isPlaying=false;
    clearInterval(timerID);
    currentStep=0;
    scheduledSteps.length=0;
    activeSounds.forEach(source=>{
        source.stop();
    });
    activeSounds.clear();
    playButton.textContent="▶ Play";
    playButton.classList.remove("playing");
    clearHighLight();
});
function clearHighLight(){
    document.querySelectorAll(".current-step").forEach(element=>{
        element.classList.remove("current-step");
    });
}
function highlightStep(step){
    clearHighLight();
    const rows=document.querySelectorAll(".instrument-row");
    rows.forEach(row=>{
        const buttons=row.querySelectorAll(".step");
        buttons[step].classList.add("current-step");
    });
    stepNumbers.children[step].classList.add("current-step");
}

function updateIndicator(){
    while(scheduledSteps.length>0 && scheduledSteps[0].time<=audioContext.currentTime){
        const next=scheduledSteps.shift();
        highlightStep(next.step);
    }
    requestAnimationFrame(updateIndicator);
}
updateIndicator();
const randomButton=document.getElementById("random");
randomButton.addEventListener("click",()=>{
    const buttons=document.querySelectorAll(".step");
    pattern.forEach((row,rowIndex)=>{
        row.forEach((step,i)=>{
            const active=Math.random()<0.25;
            pattern[rowIndex][i]=active;
            const button=buttons[rowIndex*steps+i];
            button.classList.toggle("active",active);
            button.setAttribute("aria-pressed",active);
        });
    });
});