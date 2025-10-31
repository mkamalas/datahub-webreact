import React from 'react';
import { Button, Modal } from 'antd';
import styled from 'styled-components';
import { CloseCircleOutlined } from '@ant-design/icons';

const StyledErrorContainer = styled.div`
    max-width: 600px;
    max-height: 400px;
    padding: 0px;
    overflow-y: scroll;
    ::-webkit-scrollbar {
        display: none;
    }
`;

const StyledCloseButton = styled(Button)`
    background-color: #0066f5;
    color: white;
    border: 1px solid #0066f5;
    box-shadow: 0px 2px 0px 0px #0000000a;
    border-radius: 360px;
`;

const StyledAlertContainer = styled.div`
    margin-bottom: 30px;
    padding-left: 20px;
`;

const StyledErrorMessages = styled.h1`
    color: #000000d9;
    font-family: 'Graphik UHG';
    font-size: 15px;
    font-weight: 600;
    line-height: 22px;
    letter-spacing: 0em;
    text-align: left;
`;

const StyledErrorInfo = styled.p`
    color: #000000d9;
    font-family: 'Graphik UHG';
    font-size: 14px;
    font-weight: 400;
    line-height: 22px;
    letter-spacing: 0em;
    text-align: left;
`;

const StyledHeaderContainer = styled.div`
    position: sticky;
    display: flex;
    align-content: center;
    top: 0;
    padding-bottom: 16px;
    background-color: white;
    width: 100%;
    margin-bottom: 10px;
`;

const ErrorMessages = {
    fileType: 'This file is not in .csv format and cannot be processed. Re-try upload using the correct file format.',
    invalidCharacters:
        'This file contains invalid characters. Please remove the invalid characters and re-upload the file.',
    requiredColumns: {
        datasetEnrichment:
            'This file is missing required fields: [(dataset URN) OR (dataset_container_name and dataset_name) OR (dataset_container_urn and dataset_name), enrichment_mode]. This file cannot be processed without the addition of the required fields.',
        datasetFieldEnrichment:
            'This file is missing required fields: [(dataset URN) OR (dataset_container_name and dataset_name) OR (dataset_container_urn and dataset_name), dataset_field_name, enrichment_mode]. This file cannot be proceeded without the addition of the required fields.',
        lineageEnrichment:
            'This file is missing required fields: {downstream_container_name + downstream_dataset_name} or {downstream_container_name + downstream_dataset_urn} or {downstream_container_urn + downstream_dataset_name} or {downstream_container_urn + downstream_dataset_urn}. This file cannot be processed without the addition of the required fields.',
        joinEnrichment:
            'This file is missing required fields: [{source_container_urn + source_dataset_urn} or {source_container_urn + source_dataset_name} or {source_container_name + source_dataset_name} or {source_container_name + source_dataset_urn}], {source_dataset_column_name + destination_dataset_column_name}, join_name . This file cannot be processed without the addition of the required fields.',
    },
    containerName:
        'The file cannot be processed. The container selected does not match the container listed in the file.',
    enrichmentMode: 'The enrichment mode is not correct. Retry with the valid enrichment mode[append/override].',
    DatasetUrn: 'dataset URN pattern is not correct. Retry with the valid dataset URN',
    glossaryTermUrn: 'glossary term URN pattern is not correct. Retry with the valid glossary term URN',
    glossaryTermName:
        'glossary term name should be preceded by a glossary node with a "dot" separator. Retry with the valid glossary term name (ex. glossary_node.glossary_term)',
    invalidUrn:
        'Dataset URN pattern/container URN pattern is not correct. Retry with the valid dataset URN/Container URN',
    invalidContainerContext:
        'Either upstream or downstream container information does not match with the container from where the file was uploaded',
    upstreamDownstreamColumn:
        'If either upstream or downstream dataset/column information is provided, then both upstream and downstream information are required.',
    headerMismatch: (mismatchedHeaders: string[]) =>
            `Column names  {${mismatchedHeaders.join(', ')}}  do not match with the template. Retry upload using the correct column names.`,
};

// Add props interface
interface CSVUploadErrorModalProps {
    visible: boolean;
    handleClose: () => void;
    errorList: any;
    enrichmentType: string;
}

export const CSVUploadErrorModal = ({ visible, handleClose, errorList, enrichmentType }: CSVUploadErrorModalProps) => {
    return (
        <Modal
            centered
            open={visible}
            closable={false}
            footer={[
                <StyledCloseButton onClick={handleClose} key="back">
                    Close
                </StyledCloseButton>,
            ]}
            width={600}
        >
            <StyledErrorContainer>
                <StyledHeaderContainer>
                    <span style={{ margin: 'auto 0px' }}>
                        <CloseCircleOutlined style={{ fontSize: '28px', color: 'red' }} />
                    </span>
                    <span
                        style={{
                            marginLeft: '10px',
                            fontSize: '28px',
                            fontWeight: 650,
                        }}
                    >
                        Upload Error
                    </span>
                </StyledHeaderContainer>
                {Object.keys(errorList).map((key) => {
                    return (
                        <>
                            {Boolean(key === 'fileType') && Boolean(!errorList[key]) && (
                                <StyledAlertContainer>
                                    <StyledErrorMessages>{ErrorMessages[key]}</StyledErrorMessages>
                                </StyledAlertContainer>
                            )}
                            {Boolean(key === 'headerMismatch') && Boolean(!errorList[key]) && (
                                <StyledAlertContainer>
                                    <StyledErrorMessages>{ErrorMessages[key](errorList.mismatchedHeaders)}</StyledErrorMessages>
                                </StyledAlertContainer>
                            )}
                            {Boolean(key !== 'fileType') && Boolean(key !== 'total') && Boolean(errorList[key].count) && (
                                <StyledAlertContainer>
                                    <StyledErrorMessages>
                                        {key === 'requiredColumns'
                                            ? ErrorMessages[key][enrichmentType]
                                            : ErrorMessages[key]}
                                    </StyledErrorMessages>
                                    <StyledErrorInfo>
                                        {errorList[key].count} row{errorList[key].count > 1 ? 's' : ''} has this error.{' '}
                                        {errorList[key].count <= 25
                                            ? `We are showing ${errorList[key].count} error row${errorList[key].count > 1 ? 's' : ''}:`
                                            : 'We are showing the first 25 error rows:'}
            
                                        {errorList[key].rows.map((row, index) => (
                                            <span>
                                                {row + 1}
                                                {index !== errorList[key].rows.length - 1 && ', '}
                                            </span>
                                        ))}
                                    </StyledErrorInfo>
                                </StyledAlertContainer>
                            )}
                        </>
                    );
                })}
            </StyledErrorContainer>
        </Modal>
    );
};
