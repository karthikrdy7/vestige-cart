
// Open and close mobile sidebar
function toggleMenu() {
    const sidebar = document.querySelector(".sidebar");

    if (sidebar) {
        const isOpen = sidebar.classList.toggle("active");
        document.querySelector(".menu-toggle")?.setAttribute(
            "aria-expanded",
            String(isOpen)
        );
    }
}

document.addEventListener("DOMContentLoaded", function () {
    const sidebar = document.querySelector(".sidebar");
    const menuToggle = document.querySelector(".menu-toggle");
    const menuLinks = document.querySelectorAll(".nav-link");

    if (menuToggle) {
        menuToggle.addEventListener("click", toggleMenu);
    }

    menuLinks.forEach(link => {
        link.addEventListener("click", function () {
            if (sidebar) {
                sidebar.classList.remove("active");
                menuToggle?.setAttribute("aria-expanded", "false");
            }
        });
    });
});
