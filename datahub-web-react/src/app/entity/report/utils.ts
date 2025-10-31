import moment from 'moment';
import * as ExcelJS from 'exceljs';
import { AccessGroupUsersAccessGroupUsersTableData } from './accessGroupUser/ManageAccessGroupUsers';
import { DataProductsTableData } from './dataproduct/ManageDataProduct';
import { SubscriptionsTableData } from './subscription/ManageSubscriptions';
import { LinkedResourcesTableData } from './linkedResources/LinkedResources';

export const FETCH_ENTITIES_IN_SINGLE_REQUEST = 50;

// Converts underscores to spaces, changes first letter to capital after spaces
export const sanitizeEnums = (string: string) => {
    return string
        .toLowerCase()
        .replaceAll('_', ' ')
        .replace(/(^\w{1})|(\s+\w{1})/g, (letter) => letter.toUpperCase());
};

// Converts epoch timestamp to MM/DD/YYYY HH:mm:ss string
export const sanitizeTimestamp = (epoch: any): string => {
    return moment(epoch).isValid() ? moment.utc(epoch).format('MM/DD/YYYY HH:mm:ss') : '-';
};

// Function for creating filters from TableData and a key
const createFilters = (
    data: SubscriptionsTableData[] | DataProductsTableData[] | AccessGroupUsersAccessGroupUsersTableData[] | LinkedResourcesTableData[],
    key: keyof SubscriptionsTableData | keyof DataProductsTableData | keyof AccessGroupUsersAccessGroupUsersTableData | keyof LinkedResourcesTableData,
) => {
    return [
        ...(new Set(
            data.map((d) => {
                return d[key];
            }),
        ) as any),
    ]
        .filter((id) => id && id !== '-')
        .map((id) => {
            return { text: id, value: id };
        }) as any;
};

// Function for creating filters from TableData and a key, to be used in cases where multiple pieces of data could be assigned to the same key
const createFiltersFromList = (
    data: SubscriptionsTableData[] | DataProductsTableData[] | AccessGroupUsersAccessGroupUsersTableData[] | LinkedResourcesTableData[],
    key: keyof SubscriptionsTableData | keyof DataProductsTableData | keyof AccessGroupUsersAccessGroupUsersTableData | keyof LinkedResourcesTableData,
) => {
    const newSet = new Set();
    data.map((d) => d[key].split(', ').map((c) => newSet.add(c)));
    return [...(new Set(newSet) as any)]
        .filter((id) => id && id !== '-')
        .map((id) => {
            return { text: id, value: id };
        }) as any;
};

// Creating filters for columns in Access Group Users Table
export const AccessGroupUsersColumnFilters = (data: AccessGroupUsersAccessGroupUsersTableData[]) => {
    const deptFilter = createFilters(data, 'dept');
    const countryFilter = createFilters(data, 'country');
    const rGFilter = createFilters(data, 'resourceGroup');
    const agFilter = createFilters(data, 'dataAccessGroup');
    return { deptFilter, countryFilter, rGFilter, agFilter };
};

export const LinkedResourcesColumnFilters = (data: LinkedResourcesTableData[]) => {
    const agFilter = createFilters(data, 'dataAccessGroup');
    const platformFilter = createFilters(data, 'platform');
    const instanceFilter = createFilters(data, 'instance');
    return { agFilter, platformFilter, instanceFilter };
}

// Creating filters for columns in Data Products Table
export const DataProductsColumnFilters = (data: DataProductsTableData[]) => {
    const visibilityFilter = createFilters(data, 'visibility');
    const platformFilter = createFiltersFromList(data, 'platform');
    const instanceFilter = createFiltersFromList(data, 'instance');
    const domainsFilter = createFilters(data, 'domains');
    const lobFilter = createFiltersFromList(data, 'lineOfBusiness');
    const applicationIDFilter = createFilters(data, 'applicationId');
    const populationFilter = createFiltersFromList(data, 'population');
    const dataRestrictionsFilter = createFiltersFromList(data, 'dataRestrictions');
    const classificationsFilter = createFiltersFromList(data, 'classifications');
    return {
        visibilityFilter,
        platformFilter,
        instanceFilter,
        domainsFilter,
        lobFilter,
        applicationIDFilter,
        populationFilter,
        dataRestrictionsFilter,
        classificationsFilter,
    };
};

// Creating filters for columns in Subscriptions Table
export const SubscriptionsColumnFilters = (data: SubscriptionsTableData[]) => {
    const rGFilter = createFilters(data, 'resourceGroup');
    const agFilter = createFilters(data, 'dataAccessGroup');
    const platformFilter = createFiltersFromList(data, 'platform');
    const instanceFilter = createFiltersFromList(data, 'instance');
    const businessServingFilter = createFiltersFromList(data, 'businessServing');
    const businessReasonFilter = createFiltersFromList(data, 'businessReason');
    return { rGFilter, agFilter, platformFilter, instanceFilter, businessServingFilter, businessReasonFilter };
};

export const exportToExcelAndDownload = (
    title: string,
    sheetName: 'access_group_users' | 'data_products' | 'subscriptions' | 'linked_resources',
    data: Array<Array<string>>,
) => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(sheetName);
    // Add data to worksheet
    data.forEach((row) => {
        worksheet.addRow(row);
    });

    // Add Hyperlinks
    if (sheetName === 'data_products') {
        const productIndex = data[0].indexOf('Product URL');
        const statusIndex = data[0].indexOf('Status URL');
        for (let i = 2; i <= worksheet.rowCount; i++) {
            worksheet.getCell(`${worksheet.getColumn(productIndex + 1).letter}${i}`).value = {
                text: (worksheet.getCell(`${worksheet.getColumn(productIndex + 1).letter}${i}`).value || '').toString(),
                hyperlink: data[i - 1][productIndex],
            };
            if (statusIndex !== -1) {
                worksheet.getCell(`${worksheet.getColumn(statusIndex + 1).letter}${i}`).value = {
                    text: (
                        worksheet.getCell(`${worksheet.getColumn(statusIndex + 1).letter}${i}`).value || ''
                    ).toString(),
                    hyperlink: data[i - 1][statusIndex],
                };
            }
        }
    } else if (sheetName === 'subscriptions') {
        const subscriptionIndex = data[0].indexOf('Subscription URL');
        const statusIndex = data[0].indexOf('Status URL');
        const productIndex = data[0].indexOf('Product Subscribed To URL');
        for (let i = 2; i <= worksheet.rowCount; i++) {
            worksheet.getCell(`${worksheet.getColumn(subscriptionIndex + 1).letter}${i}`).value = {
                text: (
                    worksheet.getCell(`${worksheet.getColumn(subscriptionIndex + 1).letter}${i}`).value || ''
                ).toString(),
                hyperlink: data[i - 1][subscriptionIndex],
            };
            if (statusIndex !== -1) {
                worksheet.getCell(`${worksheet.getColumn(statusIndex + 1).letter}${i}`).value = {
                    text: (
                        worksheet.getCell(`${worksheet.getColumn(statusIndex + 1).letter}${i}`).value || ''
                    ).toString(),
                    hyperlink: data[i - 1][statusIndex],
                };
            }
            if (productIndex !== -1) {
                worksheet.getCell(`${worksheet.getColumn(productIndex + 1).letter}${i}`).value = {
                    text: (
                        worksheet.getCell(`${worksheet.getColumn(productIndex + 1).letter}${i}`).value || ''
                    ).toString(),
                    hyperlink: data[i - 1][productIndex],
                };
            }
        }
    }
    // Save workbook to buffer
    return workbook.xlsx.writeBuffer().then((buffer) => {
        const blob = new Blob([buffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${title}.xlsx`;
        link.click();
        URL.revokeObjectURL(url);
    });
};

/*
    Function returns unique data from an accumulated array and a new array
    - Accumulate is what already fetched in the previous requests till now
    - And the new array contains the data fetched in the current request
    @param accumulate: array of data that has already been accumulated
    @param newData: array of data that needs to be filtered
    @returns uniqueData: array of unique data
*/
export const filterUniqueReport = (accumulate: any[], newData: any[]) => {
    const uniqueData = accumulate.concat(
        newData.filter((obj2) => !accumulate.some((obj1: any) => obj1?.urn === obj2?.urn)),
    );
    return uniqueData;
};
