alert("javacript is connected");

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

signupForm.addEventListener("submit",function(event) {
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
});
    