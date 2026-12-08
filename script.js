
const signupForm =
document.querySelector(".signupForm");
const roleButtons = document.querySelectorAll('button[name="role"]');
let selectedRole ="";

roleButtons.forEach(function(button){
button.addEventListener("click",function() {
    selectedRole = button.value; 
    roleButtons.forEach(function(btn){
        btn.classList.remove(selected);
    });
button.classList.add("selected");
});
});

if (signupForm) {
    signupForm.addEventListener("submit",function(event){
        event.preventDefault();
         if (selectedRole === "") {
        alert("Please select an account type");
        return;
    }
    if (selectedRole === "worker" ) {
        window.location.href = "landing.html";
    }
    if (selectedRole === "manager") {
        window.location.href ="managerhome.html";
    }
    if (selectedRole === "admin") {
        window.location.href ="homeadmin.html";
    }
 
});
}
    

// location popup


const searchArea = document.querySelector("#search-me");
const popupContainer = document.querySelector("#location-popup-container");

/* console.log("Search area:,searchArea);

console.log("Popup container:",popupContainer);
 */


searchArea.addEventListener("click", async function() {
    const response = await
    fetch("popup.html");
    const popupHTML = await response.text();
    popupContainer.innerHTML = popupHTML;
});

popupContainer.addEventListener("click", function(event){
if (event.target.closest("#use-location")) {
    navigator.geolocation.getCurrentPosition(
        function(position){
const latitude = position.coords.latitude;
const longitude =position.coords.longitude;
console.log("Latitude:", latitude);
console.log("Longitude:", longitude);

    },
    function(error){
        console.log("location eror:", error.message);
    }

    );
}
});

popupContainer.addEventListener("click" , function (event){
    if (event.target.closest("#not")) {
        window.location.href ="location.html"
    }
});

const openSetting = document.querySelector("#openSettingsBtn")
if (openSetting){
    openSetting.addEventListener("click", function(){
    alert(
        "please open yoyr phone settings"
    );
})
}
/* const selectedArea = "Yaba"
window.location.href="discover.html?area=" + encodeURIComponent(searchArea);

const params = new
URLSearchParams(window.location.search)

const area = params.get("area");
console.log("seleted area:" , area);

 */



























