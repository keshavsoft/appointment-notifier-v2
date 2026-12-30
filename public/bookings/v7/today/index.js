import columns from "./columns.json" with { type: "json" };
import "./qr.js";

const fetchUrl = "/api/v1/appointments/show";
const targetContainerId = "table-container-1";

const hookClick = () => {
    const control = document.getElementById(targetContainerId);

    control.addEventListener("click", (event) => {
        const clickedControl = event.target;

        if (clickedControl.tagName === "BUTTON") {
            console.log("aaaaaaaaaa", clickedControl);
            const modalEl = document.getElementById("exampleModal");
            if (modalEl && window.bootstrap?.Modal) {
                window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
            }
        };

    });
};

function formatTimeLapsed(createdAt) {
    if (!createdAt) return "";
    const diffMs = Date.now() - new Date(createdAt).getTime();
    if (Number.isNaN(diffMs) || diffMs < 0) return "";
    const totalSeconds = Math.floor(diffMs / 1000);
    if (totalSeconds < 60) return `${totalSeconds}s ago`;
    const totalMinutes = Math.floor(totalSeconds / 60);
    if (totalMinutes < 60) return `${totalMinutes}m ago`;
    const totalHours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (totalHours < 24) return minutes ? `${totalHours}h ${minutes}m ago` : `${totalHours}h ago`;
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;
    return hours ? `${days}d ${hours}h ago` : `${days}d ago`;
};

async function getData() {
    const response = await fetch(fetchUrl);
    if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
    }
    const data = await response.json();
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    return data
        .map((row, index) => ({
            ...row,
            createdAt: row.createdAt ?? (row.id ? new Date(row.id).toISOString() : ""),
            tokenNumber: row.tokenNumber ?? index + 1,
            timeLapsed: formatTimeLapsed(row.createdAt ?? row.id)
        }))
        .filter((row) => row.date === today);
};

const start = async () => {
    try {
        const TableClass = window.ks?.jsonToDom?.table?.class?.Table;
        if (!TableClass) {
            console.error("Table class not found on window.ks");
            return;
        }
        const data = await getData();

        // Table 1: Data & options in constructor; type & container in render()
        const table = new TableClass({
            data,
            columns,
            options: {
                search1: {
                    showLabel: true,
                    showHelper: true,
                    showInput: true
                },
                options: {
                    showButton: true,
                    showEditButton: false,
                    showDeleteButton: false
                },
                serial: true
            }
        });

        table.render({
            targetContainerId,
            type: "simple"
        });

        hookClick();
    } catch (err) {
        console.error("Error rendering v10 tables:", err);
    }
};

start();