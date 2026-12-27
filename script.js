
function showPage(pageId) {

    // Hide all pages
    const pages = document.querySelectorAll(".page");

    pages.forEach(page => {
        page.classList.remove("active");
    });

    // Remove active status from navigation
    const links = document.querySelectorAll(".nav-link");

    links.forEach(link => {
        link.classList.remove("active");
    });

    // Show selected page
    document.getElementById(pageId).classList.add("active");

    function toggleMenu() {
    document.querySelector(".sidebar").classList.toggle("active");
}

    // Highlight selected navigation
    const selectedLink = document.querySelector(
        `[data-page="${pageId}"]`
    );

    if (selectedLink) {
        selectedLink.classList.add("active");
    }

    // Update page title
    const titles = {
        "dashboard": "Vestige Dashboard",
        "pv-left": "PV Left",
        "extra-stock": "Extra Stock",
        "dynamic-bill": "Dynamic Bill"
    };

    document.getElementById("page-title").textContent =
        titles[pageId];
}


// Sidebar click events
const navLinks = document.querySelectorAll(".nav-link");

navLinks.forEach(link => {

    link.addEventListener("click", function(event) {

        event.preventDefault();

        const pageId = this.dataset.page;

        showPage(pageId);

    });

});
