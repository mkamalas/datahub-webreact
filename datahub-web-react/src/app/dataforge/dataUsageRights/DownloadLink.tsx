import { Alert, Button, Tooltip } from 'antd';
import React, { useState, useEffect } from 'react';
import { Buffer } from "buffer";
import { useDownloadAttachmentQuery , useDownloadUiEnrichmentAttachmentQuery } from '../../../graphql/download.generated';
import './DownloadLink.less'

export type DownloadLinkProps = {
    record: any;
    isEnrichment?: boolean;
    downloadType?: string;
};

const cellStyling: React.CSSProperties  = {
    fontSize: '14px',
    display: 'block',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    padding: '0',
    whiteSpace: 'nowrap',
    position: 'relative',
    right: '12px',
    top: '2px',
}

export const DownloadLink = ({ record , isEnrichment , downloadType }: DownloadLinkProps): JSX.Element => {
    const [fileType, setFileType] = useState('');
    const [fileName, setFileName] = useState('');
    const [downloadFileId, setDownloadFileId] = useState('');
    const [downloadError, setDownloadError] = useState(false);
    const enrichmentFileName = isEnrichment
        ? downloadType === 'file'
            ? record.name
            : `${record.name.replace('.csv', '')  }_error.csv`
        : record.name;

    const fetchedGCPData = () => {
        if(isEnrichment){
            return useDownloadUiEnrichmentAttachmentQuery({
                variables: {
                    input: downloadFileId,
                },
                skip: downloadFileId === '',
            });
        }
        return useDownloadAttachmentQuery({
            variables: {
                input: downloadFileId,
            },
            skip: downloadFileId === '',
        });
    }

    const { loading, error, data } = fetchedGCPData();
    
    useEffect(() => {
        if (downloadFileId === '') {
            return;
        }
        if (error) {
            setDownloadFileId('');
            setDownloadError(true);
            return;
        }
        if (downloadFileId && !loading && !error && data) {
            const BOM = '\uFEFF'; // Byte Order Mark for UTF-8
            var decoded = Buffer.from(data?.downloadAttachment?.data || '', 'base64');
            if (fileType.startsWith('text/')) {
                // Prepend BOM for text files to ensure correct encoding
                decoded = Buffer.from(BOM + decoded.toString('utf-8'), 'utf-8');
            }
            const blobx = new Blob([decoded], { type: fileType });
            const elemx = window.document.createElement('a');
            elemx.href = window.URL.createObjectURL(blobx);
            elemx.download = fileName;
            elemx.style.display = 'none';
            document.body.appendChild(elemx);
            elemx.click();
            document.body.removeChild(elemx);
            setDownloadFileId('');
        }
    }, [data?.downloadAttachment?.data, downloadFileId, error, loading]);

    const onDownloadFile = (_record) => {
        setFileType(record.type);
        setFileName(isEnrichment ? enrichmentFileName : record.name);
        setDownloadFileId(
            isEnrichment
                ?  `${record.id 
                      }/${ 
                      downloadType === 'file' ? record.name : record.errorFileName}`
                : record?.id,
        );
    };

    if (downloadError) {
        return <Alert type="error" message={error?.message || 'Failed to download an attachment'} />;
    }

    if (record.link === undefined) return <div className='FileNameLabel'>{record.name}</div>;
    return (
        <Button type="link" onClick={() => onDownloadFile(record)}>
            <span
                style={{
                    ...cellStyling,
                    textAlign: isEnrichment ? 'left' : 'center',
                    width: downloadType == 'errors' ? '100px' : '215px',
                }}
            >
                {isEnrichment ? <Tooltip title={enrichmentFileName}>{enrichmentFileName}</Tooltip> : record.name}
            </span>
        </Button>
    );
};
