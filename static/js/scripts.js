function closeOperacionesDropdown() {
    const dropdown = document.getElementById("operaciones-dropdown");
    const trigger = document.getElementById("btn-operaciones-menu");
    if (dropdown) dropdown.classList.remove("open");
    if (trigger) trigger.setAttribute("aria-expanded", "false");
}

function toggleOperacionesDropdown(event) {
    event.preventDefault();
    event.stopPropagation();

    const dropdown = document.getElementById("operaciones-dropdown");
    const trigger = document.getElementById("btn-operaciones-menu");
    const userDropdown = document.getElementById("user-dropdown");

    if (userDropdown) {
        userDropdown.classList.remove("open");
    }

    if (!dropdown) return;

    const isOpen = dropdown.classList.toggle("open");
    if (trigger) {
        trigger.setAttribute("aria-expanded", isOpen ? "true" : "false");
    }
}

window.toggleOperacionesDropdown = toggleOperacionesDropdown;

document.addEventListener("click", function (event) {
    const dropdown = document.getElementById("operaciones-dropdown");
    const trigger = document.getElementById("btn-operaciones-menu");
    if (!dropdown || !dropdown.classList.contains("open")) return;

    if (!dropdown.contains(event.target) && (!trigger || !trigger.contains(event.target))) {
        closeOperacionesDropdown();
    }
});

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        closeOperacionesDropdown();
    }
});

// Abre o cierra el menú desplegable del usuario y cierra otros menús abiertos
function toggleUserDropdown(event) {
    event.preventDefault();
    event.stopPropagation();

    const dropdown = document.getElementById("user-dropdown");
    const trigger = document.getElementById("btn-user-menu");
    const adminPopover = document.getElementById("admin-login-popover");

    if (adminPopover) {
        adminPopover.style.display = "none";
    }

    if (!dropdown) return;

    const isOpen = dropdown.classList.toggle("open");
    if (trigger) {
        trigger.setAttribute("aria-expanded", isOpen ? "true" : "false");
    }
}

// Cierra el menú de usuario al hacer clic fuera de él
document.addEventListener("click", function (event) {
    const dropdown = document.getElementById("user-dropdown");
    const trigger = document.getElementById("btn-user-menu");
    if (!dropdown || !dropdown.classList.contains("open")) return;

    if (!dropdown.contains(event.target) && (!trigger || !trigger.contains(event.target))) {
        dropdown.classList.remove("open");
        if (trigger) {
            trigger.setAttribute("aria-expanded", "false");
        }
    }
});

// Cierra el menú de usuario al presionar la tecla Escape
document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        const dropdown = document.getElementById("user-dropdown");
        const trigger = document.getElementById("btn-user-menu");
        if (dropdown && dropdown.classList.contains("open")) {
            dropdown.classList.remove("open");
            if (trigger) {
                trigger.setAttribute("aria-expanded", "false");
            }
        }
    }
});

// Controla la apertura y cierre del menú de navegación en pantallas pequeñas
let menuVisible = false;

function mostrarOcultarMenu() {
    const nav = document.getElementById("nav");
    if (!nav) return;

    if (menuVisible) {
        nav.className = "";
        menuVisible = false;
    } else {
        nav.className = "responsive";
        menuVisible = true;
    }
}

// Oculta el menú móvil al elegir una opción
function seleccionar() {
    const nav = document.getElementById("nav");
    if (nav) {
        nav.className = "";
    }
    menuVisible = false;
}

// Estado inicial del carrito guardado en el navegador
let carrito = JSON.parse(localStorage.getItem("carrito")) || [];
let total = parseFloat(localStorage.getItem("total")) || 0;

// Dibuja los productos del carrito, actualiza el total y guarda en localStorage
function actualizarCarrito() {
    const carritoItems = document.getElementById("carrito-items");
    const totalElement = document.getElementById("total");
    const cantidadElement = document.querySelector(".carrito-cantidad");

    if (carritoItems) {
        carritoItems.innerHTML = "";
        carrito.forEach((item, index) => {
            const carritoItem = document.createElement("div");
            carritoItem.className = "carrito-item";
            carritoItem.innerHTML = `
                <span>${item.nombre} - Bs. ${item.precio.toFixed(2)}</span>
                <button onclick="eliminarDelCarrito(${index})">
                    <i class="fa-solid fa-trash"></i>
                </button>
            `;
            carritoItems.appendChild(carritoItem);
        });
    }

    if (totalElement) {
        totalElement.textContent = total.toFixed(2);
    }

    if (cantidadElement) {
        cantidadElement.textContent = carrito.length;
    }

    localStorage.setItem("carrito", JSON.stringify(carrito));
    localStorage.setItem("total", total.toString());
}

// Agrega un producto al carrito y muestra un aviso temporal
function agregarAlCarrito(nombre, precio) {
    carrito.push({ nombre, precio });
    total += precio;
    actualizarCarrito();

    const mensaje = document.createElement("div");
    mensaje.className = "mensaje-confirmacion";
    mensaje.innerHTML = `
        <div class="mensaje-contenido">
            <i class="fa-solid fa-check"></i>
            ${nombre} agregado al carrito
        </div>
    `;
    document.body.appendChild(mensaje);

    setTimeout(() => {
        mensaje.remove();
    }, 2000);
}

// Quita un producto del carrito según su posición y recalcula el total
function eliminarDelCarrito(index) {
    total -= carrito[index].precio;
    carrito.splice(index, 1);
    actualizarCarrito();
}

// Muestra u oculta el panel lateral o contenedor del carrito
function toggleCarrito() {
    const carritoContainer = document.getElementById("carrito-container");
    if (carritoContainer) {
        carritoContainer.classList.toggle("mostrar");
    }
}

// Genera y descarga una boleta en PDF con los productos del carrito
function generarBoleta() {
    try {
        let doc;

        if (typeof window.jspdf !== "undefined") {
            window.jspdf = window.jspdf.jsPDF;
            doc = new window.jspdf();
        } else if (typeof jsPDF !== "undefined") {
            doc = new jsPDF();
        } else {
            alert("Error: La librería jsPDF no está cargada correctamente");
            return;
        }

        doc.setFontSize(22);
        doc.text("SALTEÑERIA CHIKIS", 105, 20, { align: "center" });

        doc.setFontSize(14);
        doc.text("BOLETA DE VENTA", 105, 30, { align: "center" });

        doc.setFontSize(12);
        doc.text("Fecha: " + new Date().toLocaleDateString(), 20, 40);

        doc.text("Producto", 20, 50);
        doc.text("Precio (Bs.)", 160, 50);
        doc.line(20, 55, 190, 55);

        let y = 65;

        if (carrito.length === 0) {
            doc.text("No hay items en el carrito", 20, y);
        } else {
            carrito.forEach(item => {
                doc.text(item.nombre, 20, y);
                doc.text(item.precio.toFixed(2), 160, y);
                y += 10;
            });

            doc.line(20, y + 5, 190, y + 5);
            doc.text(`Total: Bs. ${total.toFixed(2)}`, 160, y + 15);
        }

        doc.setFontSize(12);
        doc.text("¡Gracias por su compra!", 105, y + 35, { align: "center" });
        doc.text("Teléfono: 78073688", 105, y + 45, { align: "center" });

        doc.save("boleta-saltenas-chikis.pdf");
    } catch (error) {
        console.error("Error al generar la boleta:", error);
        alert("Hubo un error al generar la boleta. Por favor, intente nuevamente. Error: " + error.message);
    }
}

// Envía el resumen del carrito por WhatsApp
function realizarPedido() {
    if (carrito.length === 0) {
        alert("El carrito está vacío. Agregue productos antes de realizar el pedido.");
        return;
    }

    let mensaje = "¡Hola! Quisiera hacer un pedido:\n\n";
    carrito.forEach(item => {
        mensaje += `- ${item.nombre}: Bs. ${item.precio.toFixed(2)}\n`;
    });
    mensaje += `\nTotal: Bs. ${total.toFixed(2)}`;

    const telefono = "78073688";
    const url = `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;

    try {
        window.open(url, "_blank");
    } catch (error) {
        console.error("Error al abrir WhatsApp:", error);
        alert("Hubo un error al abrir WhatsApp. Por favor, intente nuevamente.");
    }
}

// Inicializa el carrito al cargar el DOM
document.addEventListener("DOMContentLoaded", actualizarCarrito);

// Agrega una clase al encabezado cuando el usuario hace scroll hacia abajo
(function initHeaderScroll() {
    const header = document.getElementById("main-header");
    if (!header) return;

    window.addEventListener("scroll", function () {
        header.classList.toggle("scrolled", window.scrollY > 40);
    }, { passive: true });
})();

// Reproduce o pausa el video de presentación según su visibilidad y clics del usuario
(function initVideoObserver() {
    const video = document.getElementById("presentacion-video");
    const overlay = document.getElementById("phonePlayOverlay");
    const trigBtn = document.getElementById("videoPlayBtn");

    if (!video) return;

    function hideOverlay() {
        if (overlay) overlay.classList.add("hidden");
    }

    function showOverlay() {
        if (overlay) overlay.classList.remove("hidden");
    }

    if (trigBtn) {
        trigBtn.addEventListener("click", function () {
            video.scrollIntoView({ behavior: "smooth", block: "center" });
            setTimeout(function () {
                video.play().catch(function () {});
                hideOverlay();
            }, 600);
        });
    }

    if (overlay) {
        overlay.addEventListener("click", function () {
            if (video.paused) {
                video.play().catch(function () {});
                hideOverlay();
            } else {
                video.pause();
                showOverlay();
            }
        });
    }

    const observer = new IntersectionObserver(
        function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    video.muted = true;
                    video.play().then(function () {
                        hideOverlay();
                    }).catch(function () {});
                } else {
                    if (!video.paused) {
                        video.pause();
                        showOverlay();
                    }
                }
            });
        },
        { threshold: 0.40 }
    );

    observer.observe(video);
})();

// Funciones exclusivas de la vista del Informe Técnico
document.addEventListener("DOMContentLoaded", function () {
    const fill = document.getElementById("docProgressFill");
    const bar = document.getElementById("docProgressBar");
    if (fill) {
        window.addEventListener("scroll", function () {
            const scrollTop = window.scrollY || document.documentElement.scrollTop;
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
            fill.style.width = pct + "%";
            if (bar) {
                bar.setAttribute("aria-valuenow", Math.round(pct));
            }
        }, { passive: true });
    }

    document.querySelectorAll(".doc-toc-chapter > a").forEach(function (link) {
        link.addEventListener("click", function () {
            const chapter = this.closest(".doc-toc-chapter");
            if (!chapter) return;
            const isOpen = chapter.classList.contains("toc-open");
            document.querySelectorAll(".doc-toc-chapter").forEach(function (c) {
                c.classList.remove("toc-open");
            });
            if (!isOpen) {
                chapter.classList.add("toc-open");
            }
        });
    });

    const anchors = [
        "generalidades", "introduccion", "antecedentes", "planteamiento",
        "arbol-problemas", "formulacion", "proposito", "metodo", "justificacion", "planificacion",
        "marco-teorico", "modelo-ambiental", "modelo-comportamiento",
        "modelo-objetos", "clases-oo"
    ];
    const tocLinks = document.querySelectorAll(".doc-toc-section li a, .doc-toc-chapter > a");

    if (tocLinks.length > 0) {
        function onInformeScroll() {
            let current = "";
            anchors.forEach(function (id) {
                const el = document.getElementById(id);
                if (el && window.scrollY >= el.offsetTop - 130) {
                    current = id;
                }
            });

            tocLinks.forEach(function (link) {
                link.classList.remove("toc-active");
                const href = link.getAttribute("href");
                if (href === "#" + current) {
                    link.classList.add("toc-active");
                }
            });
        }

        window.addEventListener("scroll", onInformeScroll, { passive: true });
        onInformeScroll();
    }

    const btn = document.getElementById("sidebarToggle");
    const sidebar = document.getElementById("docSidebar");
    const icon = document.getElementById("sidebarToggleIcon");

    if (btn && sidebar) {
        btn.addEventListener("click", function () {
            sidebar.classList.toggle("collapsed");
            const isCollapsed = sidebar.classList.contains("collapsed");
            btn.setAttribute("aria-expanded", String(!isCollapsed));
            if (icon) {
                icon.className = isCollapsed ? "fa-solid fa-chevron-down" : "fa-solid fa-chevron-up";
                icon.style.fontSize = "0.7rem";
                icon.style.color = "var(--gold-400)";
            }
        });
    }
});