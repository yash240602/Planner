"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatISTDate = formatISTDate;
exports.getISTDate = getISTDate;
function formatISTDate(date) {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(date);
}
function getISTDate() {
    return new Date(new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(new Date()));
}
//# sourceMappingURL=date.js.map