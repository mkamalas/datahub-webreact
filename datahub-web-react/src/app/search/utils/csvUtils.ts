import * as ExcelJS from 'exceljs';
import { Buffer } from "buffer";
import { productFieldsHeader, schemaFieldsHeader, subscriptionFieldsHeader } from '../../dataforge/shared';

export function downloadFile(data: string, title: string) {
    const BOM = '\uFEFF'; // Byte Order Mark for UTF-8
    const blobx = new Blob([BOM + data], { type: 'text/plain;charset=utf-8' }); // ! Blob
    const elemx = window.document.createElement('a');
    elemx.href = window.URL.createObjectURL(blobx); // ! createObjectURL
    elemx.download = title;
    elemx.style.display = 'none';
    document.body.appendChild(elemx);
    elemx.click();
    document.body.removeChild(elemx);
}

export function downloadXlsxFile(workbook: ExcelJS.Workbook, title: string) {
    workbook.xlsx.writeBuffer().then((buffer) => {
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = title;
        link.click();
    });
}

export function appendXlsxContents(workbook: ExcelJS.Workbook, fieldNames: string[], rows: string[][], sheetName: string) {
    const worksheet = workbook.addWorksheet(sheetName);
    worksheet.addRow(fieldNames);
    rows.forEach((row) => {
        worksheet.addRow(row);
    });
}

export function downloadRowsAsXlsx(
    fieldNames: string[],
    rows: string[][],
    title: string,
    datasetsData?: string[][],
    productsData?: string[][],
    subscriptionsData?: string[][],
    schemaFields?: boolean,
    productSubscriptionFields?: boolean,
) {
     // Our new exceljs workbook
    const workbook = new ExcelJS.Workbook();
    const hasDataset = rows.some((row) => row[2] === 'DATASET');
    appendXlsxContents(workbook, fieldNames, rows, 'Entity');
    if (hasDataset && schemaFields) {
        const worksheets = workbook.addWorksheet('Datasets');
        worksheets.addRow(schemaFieldsHeader);
        datasetsData?.forEach((data) => {
            worksheets.addRow(data);
        });
    }
    if (hasDataset) {
        appendXlsxContents(workbook, productFieldsHeader, productsData || [], 'Data Products');
        if (productSubscriptionFields) {
            appendXlsxContents(workbook, subscriptionFieldsHeader, subscriptionsData || [], 'Subscriptions');
        }
    }
    downloadXlsxFile(workbook, title);
}

function createCsvContents(fieldNames: string[], rows: string[][]): string {
    let contents = `${fieldNames.join(',')}`;
    rows.forEach((row) => {
        // quotes need to be escaped for CSVs -> " becomes ""
        const rowValues = row.map((rowEl) => {
            if (rowEl === undefined || rowEl === null) {
              return ''; // Replace undefined with empty string
            }
            return `"${rowEl.replace(/"/g, '""')}"`;
          });
          contents = contents.concat(`\n${rowValues.join(',')}`);
        });

    return contents;
}

export function downloadRowsAsCsv(fieldNames: string[], rows: string[][], title: string) {
    const csvFileContents = createCsvContents(fieldNames, rows);
    downloadFile(csvFileContents, title);
}
