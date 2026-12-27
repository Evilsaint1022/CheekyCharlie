
const { EmbedBuilder } = require("discord.js");
const db = require("../../Handlers/database");

// Dev Testing Console Logs Channel
// const LogsChannel = `1545687271347331133`;

// Production Console Logs Channel
const LogsChannel = `1586325318199939123`;

let client;
let installed = false;

const logQueue = [];
let processingQueue = false;

const originalConsole = {
    log: console.log,
    error: console.error,
    warn: console.warn,
    info: console.info,
    debug: console.debug
};

// Proccessing Console logs Queue
async function processQueue() {

    if (processingQueue) return;

    processingQueue = true;

    while (logQueue.length > 0) {

        const { channel, message } = logQueue.shift();

        try {
            await channel.send({ content: `\`\`\`${message}\`\`\`` });
        } catch (error) {
            originalConsole.error("[ConsoleLogger] Failed to send log:", error);
        }

        // Wait 10 seconds before sending the next message
        await new Promise(resolve => setTimeout(resolve, 10000));
    }

    processingQueue = false;
}

// Formatting Function ---------------------------------------------------------------------------------
function formatMessage(args) {
    return args.map(arg => {

        let message;

        if (arg instanceof Error) {
            message = arg.stack || arg.message;
        } else if (typeof arg === "object" && arg !== null) {
            message = JSON.stringify(arg, null, 2);
        } else {
            message = String(arg);
        }

        // Remove ANSI colour and formatting codes
        return message.replace(/\x1B\[[0-9;]*m/g, "");

    }).join(" ");
}

// -----------------------------------------------------------------------------------------------------

function sendLog(type, args) {

    // Keep the original console output
    originalConsole[type](...args);

    if (!client) return;

    const message = formatMessage(args);

    // Get your configured Discord channel ID
    const channelId = LogsChannel;

    if (!channelId) return;

    const channel = client.channels.cache.get(channelId);

    if (!channel || !channel.isTextBased()) return;

    const colors = {
        log: 0x3498DB,
        info: 0x2ECC71,
        warn: 0xF1C40F,
        error: 0xE74C3C,
        debug: 0x9B59B6
    };

    logQueue.push({ channel, message });

    processQueue();
}

// -----------------------------------------------------------------------------------------------------

module.exports = {

    install(discordClient) {

        if (installed) return;

        client = discordClient;

        for (const type of Object.keys(originalConsole)) {
            console[type] = (...args) => sendLog(type, args);
        }

        installed = true;

        // originalConsole.log("[ConsoleLogger] Console logging enabled.");
    }

};
