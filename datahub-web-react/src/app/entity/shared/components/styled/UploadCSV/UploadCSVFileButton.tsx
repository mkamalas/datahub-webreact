import React, { useState } from 'react';
import { UploadOutlined } from '@ant-design/icons';
import { Button, message } from 'antd';
import Papa from 'papaparse';
import styled from 'styled-components';
import { useEntityData } from '../../../EntityContext';
import { CSVUploadErrorModal } from './CSVUploadErrorModal';
import { UploadCSVFormModal } from './UploadCSVFormModal';
import {
    lineageEnrichmentHeader,
    datasetEnrichmentHeader,
    datasetFieldEnrichmentHeader,
    joinEnrichmentHeader,
} from '../../../../../dataforge/shared';
import { useGetAuthenticatedUser } from "../../../../../useGetAuthenticatedUser";

export const UploadCsvButton = styled(Button)`
    font-weight: normal;
    font-family: 'Arial';
    font-size: 14px;
    color: #000000;
    padding-left: 12px;
    padding-right: 12px;
`;

const initialErrorState = {
    total: 0,
    fileType: true,
    headerMismatch: true,
    invalidCharacters: {
        count: 0,
        rows: [] as any,
    },
    requiredColumns: {
        count: 0,
        rows: [] as any,
    },
    containerName: {
        count: 0,
        rows: [] as any,
    },
    enrichmentMode: {
        count: 0,
        rows: [] as any,
    },
    DatasetUrn: {
        count: 0,
        rows: [] as any,
    },
    glossaryTermUrn: {
        count: 0,
        rows: [] as any,
    },
    glossaryTermName: {
        count: 0,
        rows: [] as any,
    },
    invalidUrn: {
        count: 0,
        rows: [] as any,
    },
    invalidContainerContext: {
        count: 0,
        rows: [] as any,
    },
    upstreamDownstreamColumn: {
        count: 0,
        rows: [] as any,
    },   
};

export const UploadCSVFileButton = ({ enableBusinessEnrichment, enableLineageEnrichment, enableJoinEnrichment }) => {
    const { urn, entityData, entityType } = useEntityData();
    const [showErrorModal, setShowErrorModal] = useState(false);
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [errorState, setErrorState] = useState(initialErrorState);
    const [uploadEnrichmentType, setUploadEnrichmentType] = useState('');
    const user = useGetAuthenticatedUser();
    const isStructuredPropertyEnabled=
    (user && user?.platformPrivileges?.enableStructuredPropertyFromUI) || false;
   
    const enrichmentTypes = {
        datasetEnrichment: {
            name: 'Dataset enrichment',
            tooltip: 'This option can be used to ingest enrichments at Dataset level only',
            enabled: enableBusinessEnrichment,
            expectedHeaders: datasetEnrichmentHeader,
        },
        datasetFieldEnrichment: {
            name: 'Dataset Field enrichment',
            tooltip: 'This option can be used to ingest enrichments at Field level only',
            enabled: enableBusinessEnrichment,
            expectedHeaders: datasetFieldEnrichmentHeader,
        },
        lineageEnrichment: {
            name: 'Lineage',
            tooltip: 'This option can be used to ingest Lineage information in bulk',
            enabled: enableLineageEnrichment,
            expectedHeaders: lineageEnrichmentHeader,
        },
        joinEnrichment: {
            name: 'Join',
            tooltip: 'This option can be used to ingest Join information in bulk',
            enabled: enableJoinEnrichment,
            expectedHeaders: joinEnrichmentHeader,
        },
    };

    const validationColumnNames = {
        lineageEnrichment: {
            checkPatternColumns: [
                'upstream_container_urn',
                'upstream_dataset_urn',
                'downstream_container_urn',
                'downstream_dataset_urn',
            ],
            checkContainerContextColumns: [
                'upstream_container_urn',
                'upstream_container_name',
                'downstream_container_urn',
                'downstream_container_name',
            ],
        },
        joinEnrichment: {
            checkPatternColumns: [
                'source_container_urn',
                'source_dataset_urn',
                'destination_container_urn',
                'destination_dataset_urn',
            ],
            checkContainerContextColumns: [
                'source_container_urn',
                'source_container_name',
                'destination_container_urn',
                'destination_container_name',
            ],
        },
    };

    const updateErrorCount = (type, index, errorCount, mismatchedHeaders: string[] = []) => {
        if (type === 'fileType') {
            errorCount.fileType = index;
            if (!index) errorCount.total += 1;
            return;
        }
        if (type === 'headerMismatch') {
            errorCount.headerMismatch = index;
            if (!index) {
                errorCount.total += 1;
                errorCount.mismatchedHeaders = mismatchedHeaders;
            }
            return;
        }
        if (type === 'structuredPropertiesHeaderMismatch'){
            errorCount.structuredPropertiesHeaderMismatch = index;
            if (!index){ errorCount.total += 1;
                errorCount.mismatchedHeaders=mismatchedHeaders
            }
            return;
           
        }
        errorCount.total += 1;
        if (errorCount[type].rows.length < 25) errorCount[type].rows.push(index + 1);
        errorCount[type].count += 1;
    };

    // Function to validate the file type
    const checkFileType = (fileType, errorCount) => {
        if (fileType !== 'text/csv') {
            updateErrorCount('fileType', false, errorCount);
            return false;
        }
        updateErrorCount('fileType', true, errorCount);
        return true;
    };

    // Function to check if the values of the required columns are present
    const checkCombination = (item, containerProperty, datasetProperty) => {
        const checkStringProperty = (item, propertyName) => {
            return item[propertyName] && typeof item[propertyName] === 'string';
        };

        return checkStringProperty(item, containerProperty) && checkStringProperty(item, datasetProperty);
    };

    const checkRequiredColumns = (item, index: Number, errorCount, enrichmentType) => {
        if (enrichmentType === 'lineageEnrichment') {
            const downstreamValid =
                checkCombination(item, 'downstream_container_urn', 'downstream_dataset_urn') ||
                checkCombination(item, 'downstream_container_name', 'downstream_dataset_name') ||
                checkCombination(item, 'downstream_container_urn', 'downstream_dataset_name') ||
                checkCombination(item, 'downstream_container_name', 'downstream_dataset_urn');

            const upstreamValid =
                checkCombination(item, 'upstream_container_urn', 'upstream_dataset_urn') ||
                checkCombination(item, 'upstream_container_name', 'upstream_dataset_name') ||
                checkCombination(item, 'upstream_container_urn', 'upstream_dataset_name') ||
                checkCombination(item, 'upstream_container_name', 'upstream_dataset_urn');

            const allValidCombinations = downstreamValid && upstreamValid;

            if (!allValidCombinations) updateErrorCount('requiredColumns', index, errorCount);
            return allValidCombinations;
        }

        if (enrichmentType === 'joinEnrichment') {
            const sourceValid =
                checkCombination(item, 'source_container_urn', 'source_dataset_urn') ||
                checkCombination(item, 'source_container_name', 'source_dataset_name') ||
                checkCombination(item, 'source_container_urn', 'source_dataset_name') ||
                checkCombination(item, 'source_container_name', 'source_dataset_urn');

            const destinationValid =
                checkCombination(item, 'destination_container_urn', 'destination_dataset_urn') ||
                checkCombination(item, 'destination_container_name', 'destination_dataset_name') ||
                checkCombination(item, 'destination_container_urn', 'destination_dataset_name') ||
                checkCombination(item, 'destination_container_name', 'destination_dataset_urn');

            const allValidCombinations =
                sourceValid &&
                destinationValid &&
                checkCombination(item, 'source_dataset_column_name', 'destination_dataset_column_name') &&
                item['join_name'] &&
                typeof item['join_name'] === 'string';
            if (!allValidCombinations) updateErrorCount('requiredColumns', index, errorCount);
            return allValidCombinations;
        }

        const isFieldPresent = enrichmentType === 'datasetFieldEnrichment';

        const allValidCombinations =
            ((item.dataset_urn && typeof item.dataset_urn === 'string') ||
                (item.dataset_container_name &&
                    item.dataset_name &&
                    typeof item.dataset_container_name === 'string' &&
                    typeof item.dataset_name === 'string') ||
                (item.dataset_container_urn &&
                    item.dataset_name &&
                    typeof item.dataset_container_urn === 'string' &&
                    typeof item.dataset_name === 'string')) &&
            item.enrichment_mode &&
            (isFieldPresent ? item.dataset_field_name && typeof item.dataset_field_name === 'string' : true);

        if (!allValidCombinations) updateErrorCount('requiredColumns', index, errorCount);
        return allValidCombinations;
    };

    // Function to check if the container urn present in the file matches the container urn of the page
    const checkcontainerName = (item, index, errorCount) => {
        if (!item.dataset_container_urn && !item.dataset_container_name) {
            updateErrorCount('containerName', index, errorCount);
            return;
        }
        const containerName = entityData?.properties?.name;
        // Prioritize urn over name
        const iscontainerNamePresent = item.dataset_container_urn
            ? item.dataset_container_urn == urn
            : item.dataset_container_name == containerName;
        if (!iscontainerNamePresent) updateErrorCount('containerName', index, errorCount);
        return iscontainerNamePresent;
    };

    // Function to check if enrichment mode column contains values in ["append","override"]
    const checkEnrichmentMode = (item, index, errorCount) => {
        if (!item.enrichment_mode) {
            return;
        }
        const enrichmentMode = ['append', 'override'];
        const isEnrichmentModeValid = enrichmentMode.includes(item.enrichment_mode?.toLowerCase().trim());
        if (!isEnrichmentModeValid) updateErrorCount('enrichmentMode', index, errorCount);
        return isEnrichmentModeValid;
    };

    // Function to check if the dataset urn is in the correct format
    const checkDatasetUrn = (item, index, errorCount) => {
        if (!item.dataset_urn) {
            return true;
        }
        const regex = /^urn:li:dataset:\(urn:li:dataPlatform:([^,]+?),(?:([^,.]+?)\.)?([^,]+),(\w+)\)$/;
        const isDatasetUrnValid = regex.test(item.dataset_urn.trim());
        if (!isDatasetUrnValid) updateErrorCount('DatasetUrn', index, errorCount);
        return isDatasetUrnValid;
    };

    const checkUrnPattern = (item, index, errorCount, columnNames) => {
        const dataset_regex = /^urn:li:dataset:\(urn:li:dataPlatform:([^,]+?),(?:([^,.]+?)\.)?([^,]+),(\w+)\)$/;
        const container_regex = /^urn:li:container:(.+)$/;
        const [containerUrn1, datasetUrn1, containerUrn2, datasetUrn2] = columnNames;

        const isUrnValid =
            (!item[datasetUrn1] || dataset_regex.test(item[datasetUrn1].trim())) &&
            (!item[containerUrn1] || container_regex.test(item[containerUrn1].trim())) &&
            (!item[datasetUrn2] || dataset_regex.test(item[datasetUrn2].trim())) &&
            (!item[containerUrn2] || container_regex.test(item[containerUrn2].trim()));

        if (!isUrnValid) updateErrorCount('invalidUrn', index, errorCount);
        return isUrnValid;
    };

    // Function to check for Container Context
    const checkContainerContext = (item, index, errorCount, columnNames) => {
        const [containerUrn1, containerName1, containerUrn2, containerName2] = columnNames;

        if (!item[containerUrn1] && !item[containerName1] && !item[containerUrn2] && !item[containerName2]) {
            updateErrorCount('invalidContainerContext', index, errorCount);
            return;
        }
        const containerName = entityData?.properties?.name;
        // Prioritize urn over name
        const isInContainerContext =
            (item[containerUrn1] ? item[containerUrn1] == urn : item[containerName1]?.toLowerCase() == containerName?.toLowerCase()) ||
            (item[containerUrn2] ? item[containerUrn2] == urn : item[containerName2]?.toLowerCase() == containerName?.toLowerCase());

        if (!isInContainerContext) updateErrorCount('invalidContainerContext', index, errorCount);
        return isInContainerContext;
    };

    // Function to check if glosary urn is in the correct format
    const checkGlossaryUrn = (item, index, errorCount, enrichmentType) => {
        const regex = /^urn:li:glossaryTerm:(.+)$/;
        const isFieldPresent = enrichmentType === 'datasetFieldEnrichment';
        const glossary_term_urn = isFieldPresent ? 'dataset_field_glossary_term_urns' : 'dataset_glossary_term_urns';
        const glossary_term_urn_array = item[glossary_term_urn] ? item[glossary_term_urn].split(',') : [];

        const isGlossaryUrnValid = glossary_term_urn_array.every((glossaryUrn) => regex.test(glossaryUrn.trim()));

        if (!isGlossaryUrnValid) updateErrorCount('glossaryTermUrn', index, errorCount);
        return isGlossaryUrnValid;
    };

    // Function to check if the file contains any non-UTF-8 characters
    const checkForInvalidCharacters = (item, index, errorCount, enrichmentType) => {
        const checkForInvalidCharacters = Object.values(item).some((value) => String(value).includes('\uFFFD'));
        if (checkForInvalidCharacters) updateErrorCount('invalidCharacters', index, errorCount);
        return checkForInvalidCharacters;
    };

    // Function to check if the values of the required columns are present
    const checkUpstreamDownstreamColumn = (item, index: number, errorCount) => {
        const bothColumnsFilled = item.upstream_column_name && item.downstream_column_name;
        const bothColumnsEmpty = !item.upstream_column_name && !item.downstream_column_name;
        if (!(bothColumnsFilled || bothColumnsEmpty)) {
            updateErrorCount('upstreamDownstreamColumn', index, errorCount);
            return false;
        }
    };

    // Function to remove extra spaces from the keys and values of the object
    // Also remove the extra blank lines at the end of the file
    const removeExtraSpaces = (parsedData) => {
        // Remove extra blank lines at the end of the file
        while (
            parsedData.length > 0 &&
            Object.values(parsedData[parsedData.length - 1]).every((value) => value === '')
        ) {
            parsedData.pop();
        }

        // Remove extra spaces present in keys
        let data = parsedData.map((row) => {
            return Object.keys(row).reduce((acc, key) => {
                acc[key.trim()] = row[key];
                return acc;
            }, {});
        });

        // Remove extra spaces present in values
        data = data.map((row) => {
            return Object.keys(row).reduce((acc, key) => {
                acc[key] = row[key].trim();
                return acc;
            }, {});
        });

        return data;
    };

    // Function to parse the CSV file content
    const parseCSV = (csvString) => {
        // Remove BOM if present
        while (
            csvString.charCodeAt(0) === 0xfeff ||
            (csvString.charCodeAt(0) === 0xef && csvString.charCodeAt(1) === 0xbb && csvString.charCodeAt(2) === 0xbf)
        ) {
            if (csvString.charCodeAt(0) === 0xfeff) {
                csvString = csvString.slice(1);
            } else if (
                csvString.charCodeAt(0) === 0xef &&
                csvString.charCodeAt(1) === 0xbb &&
                csvString.charCodeAt(2) === 0xbf
            ) {
                csvString = csvString.slice(3);
            }
        }
        const parsedData = Papa.parse(csvString, {
            header: true,
            complete (results) {
                return results.data;
            },
        }).data;
        return removeExtraSpaces(parsedData);
    };

    // Function to run Client side validation
    const validate = (fileContent, errorCount, enrichmentType, actualHeaders) => {
        // Check if the file content is valid and return false if any of the validation fails
        fileContent.forEach((element, index) => {
            checkForInvalidCharacters(element, index, errorCount, enrichmentType);
            checkRequiredColumns(element, index, errorCount, enrichmentType);
            if (enrichmentType === 'datasetEnrichment' || enrichmentType === 'datasetFieldEnrichment') {
                checkcontainerName(element, index, errorCount);
                checkEnrichmentMode(element, index, errorCount);
                checkDatasetUrn(element, index, errorCount);
                checkGlossaryUrn(element, index, errorCount, enrichmentType);
            }
            if (enrichmentType === 'lineageEnrichment' || enrichmentType === 'joinEnrichment') {
                checkUrnPattern(element, index, errorCount, validationColumnNames[enrichmentType].checkPatternColumns);
                checkContainerContext(
                    element,
                    index,
                    errorCount,
                    validationColumnNames[enrichmentType].checkContainerContextColumns,
                );
                enrichmentType === 'lineageEnrichment' && checkUpstreamDownstreamColumn(element, index, errorCount);
            }
        });
    };

    const checkSpellingOfTheHeader = (receivedHeaders, enrichmentType, errorCount, structuredPropertyEnabled) => {
        const { expectedHeaders } = enrichmentTypes[enrichmentType];
        const mismatchedHeaders: string[] = [];
        for (const receivedHeader of receivedHeaders) {
            const trimmedHeader = receivedHeader.trim();
            const headerExists = expectedHeaders.some(header => header.trim() === trimmedHeader);
            const hasSpPrefix = trimmedHeader.startsWith('sp_');
            if (structuredPropertyEnabled) {
                if (!headerExists && !hasSpPrefix) {
                    mismatchedHeaders.push(trimmedHeader);
                }
            } else {
                if (!headerExists) {
                    mismatchedHeaders.push(trimmedHeader);
                }
            }
        }
    
        if (mismatchedHeaders.length > 0) {
            updateErrorCount('headerMismatch', false, errorCount, mismatchedHeaders);
            return false;
        }
        updateErrorCount('headerMismatch', true, errorCount);
        return true;
    };

    // Function to read the file content
    const readFileContent = (file) => {
        const base64Prefix = 'data:text/csv;base64,';
        const encodedCsvData = file.substring(base64Prefix.length);

        // Decode base64 to Uint8Array
        function base64ToUint8Array(base64){
            const binaryString = atob(base64);
            const len = binaryString.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }
            return bytes;
        }

        const bytes = base64ToUint8Array(encodedCsvData);
        let decodedCsvData = new TextDecoder('utf-8').decode(bytes);
        return parseCSV(decodedCsvData);
    };

    // Fucntion to handle operations done before file upload
    const handleBeforeFileUpload = async (file, enrichmentType) => {
        try {
            setUploadEnrichmentType(enrichmentType);
            const errorCount = {
                total: 0,
                fileType: true,
                headerMismatch: true,
                invalidCharacters: {
                    count: 0,
                    rows: [] as any,
                },
                requiredColumns: {
                    count: 0,
                    rows: [] as any,
                },
                containerName: {
                    count: 0,
                    rows: [] as any,
                },
                enrichmentMode: {
                    count: 0,
                    rows: [] as any,
                },
                DatasetUrn: {
                    count: 0,
                    rows: [] as any,
                },
                glossaryTermUrn: {
                    count: 0,
                    rows: [] as any,
                },
                glossaryTermName: {
                    count: 0,
                    rows: [] as any,
                },
                invalidUrn: {
                    count: 0,
                    rows: [] as any,
                },
                invalidContainerContext: {
                    count: 0,
                    rows: [] as any,
                },
                upstreamDownstreamColumn: {
                    count: 0,
                    rows: [] as any,
                },

            };

            // Validate wheather the file is a CSV file
            if (checkFileType(file?.type, errorCount)) {
                const fileContent = readFileContent(file?.data);
                const actualHeaders = Object.keys(fileContent[0]);
                // Validate whether the headers matches with the template
                if (checkSpellingOfTheHeader(actualHeaders, enrichmentType, errorCount,isStructuredPropertyEnabled)) {
                    validate(fileContent, errorCount, enrichmentType, actualHeaders);
                }
            }
            if (errorCount.total) {
                setErrorState(errorCount);
                setShowErrorModal(true);
            }
            return !errorCount.total;
        } catch (err) {
            message.error(`Error reading file:${  err}`);
            return false;
        }
    };

    return (
        <>
            <UploadCSVFormModal
                visible={showUploadModal}
                enrichmentTypes={enrichmentTypes}
                containerUrn={urn}
                containerName={entityData?.properties?.name as string}
                handleCancel={() => {
                    setShowUploadModal(false);
                }}
                handleBeforeFileUpload={handleBeforeFileUpload}
                readFileContent={readFileContent}
                isStructuredPropertyEnabled={isStructuredPropertyEnabled}
            />
            <CSVUploadErrorModal
                visible={showErrorModal}
                handleClose={() => {
                    setShowErrorModal(false);
                }}
                errorList={errorState}
                enrichmentType={uploadEnrichmentType}
            />
            <UploadCsvButton type="text" icon={<UploadOutlined />} onClick={() => setShowUploadModal(true)}>
                Upload
            </UploadCsvButton>

        </>
    );
};
