const bpmSlider=document.getElementById("bpm");
const bpmValue=document.getElementById("bpm-value");
let bpm=120;
bpmSlider.addEventListener("input",()=>{
    bpm=Number(bpmSlider.value);
    bpmValue.textContent=bpm;
});
const instruments=[
    {name:"Kick",sound:"kick",color:"#ff665e"},
    {name:"Snare",sound:"snare",color:"#ff9f43"},
    {name:"Hi-Hat",sound:"hihat",color:"#ffdc5e"},
    {name:"Open Hat",sound:"openhat",color:"#a3ff12"},
    {name:"Clap",sound:"clap",color:"#48dbab"},
    {name:"Tom",sound:"tom",color:"#54a0ff"},
    {name:"Rim",sound:"rim",color:"#a78bfa"},
    {name:"Crash",sound:"crash",color:"#ff6bcb"}
];
const steps=16;
const grid=document.getElementById("grid");
const stepNumbers=document.getElementById("step-numbers");
const pattern=[];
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
    row.appendChild(label);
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