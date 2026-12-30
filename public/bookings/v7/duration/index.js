import columns from "./columns.json" with { type: "json" };

const fetchUrl = "/api/v1/appointments/show";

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

    return data.map((row, index) => ({
        ...row,
        createdAt: row.createdAt ?? (row.id ? new Date(row.id).toISOString() : ""),
        tokenNumber: row.tokenNumber ?? index + 1,
        timeLapsed: formatTimeLapsed(row.createdAt ?? row.id)
    }));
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
                options1: {
                    showButton: true,
                    showEditButton: true,
                    showDeleteButton: true
                },
                serial: true
            }
        });

        table.render({
            targetContainerId: "table-container-1",
            type: "simple"
        });
    } catch (err) {
        console.error("Error rendering v10 tables:", err);
    }
};

start();