import React, { useState } from 'react';
import { DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import { Button, Upload } from 'antd';
import Table, { ColumnType } from 'antd/lib/table';
import { UploadFile, UploadProps } from 'antd/lib/upload/interface';
import { useLocation } from 'react-router';
import errorOutline from '../../../images/errorOutline.svg';
import './DataUsageRightsPage.less';
import { DownloadLink } from './DownloadLink';
import { NewStyledButton } from '@src/app/shared/styleUtils';

interface OnChangeHandler {
    (e): void;
}

interface AttachmentInputProps {
    value?: any;
    onChange?: OnChangeHandler;
    disabled?: boolean;
    originalValue?: any;
    showInfo: boolean;
}

interface ImportantInfoProps {
    content: any;
}

export const toBase64 = async (file) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            resolve(reader.result as string);
        };
        reader.onerror = (error) => reject(error);
});

export const FileSelect = ({ value, disabled, onChange, showInfo }: AttachmentInputProps) => {
    const [fileList, setFileList] = useState<UploadFile[]>([]);
    const location = useLocation();
    const approvalsPage = location.pathname.includes('approvals');

    const ImportantInfo = (props: ImportantInfoProps): JSX.Element => {
        return (
            <div className="imp-info-item" style={{ display: 'flex', alignItems: 'start', gap: '3px' }}>
                <img src={errorOutline} alt="error" className="info-logo" />
                <div className="info-content">{props.content} </div>
            </div>
        );
    };

    const DataOverwrite = (oldList, mergedList) => {
        const mergedMap = new Map(mergedList?.map((item) => [item.name, item.data]));
        return oldList?.map((item) => ({ ...item, data: mergedMap?.get(item.name) ?? item.data }));
    };

    const IdRetain = (oldList, mergedList) => {
        const oldMap = new Map(oldList?.map((item) => [item.name, item.id]));
        return mergedList?.map((item) => ({ ...item, id: oldMap?.get(item.name) ?? item.id }));
    };

    const getFileData = async (newFileList) => {
        const fileData = newFileList?.map((file) => toBase64(file.originFileObj));
        await Promise.all(fileData).then((results) => {
            let mergedList = newFileList?.map((file, index) => ({
                id: file.uid,
                name: file.name,
                type: file.type,
                size: file.size,
                link: file.link,
                data: results && results.length > index ? results[index] : '',
            }));
            let oldList = value?.map((file) => ({
                id: file.id,
                name: file.name,
                type: file.type,
                size: file.size,
                link: file.link,
                data: '',
            }));
            oldList = DataOverwrite(oldList, mergedList);
            mergedList = IdRetain(oldList, mergedList);

            const uniqueList = (oldList?.length > 0 ? oldList?.concat(mergedList) : mergedList)?.filter(
                (val, index, self) => index === self?.findIndex((t) => t.name === val.name),
            );
            onChange?.(uniqueList);
        });
    };

    const onRemoveFile = (record) => {
        const filteredList = value?.filter((item) => record.id !== item.id);
        setFileList(fileList?.filter((item) => record.name !== item.name));
        onChange?.(filteredList);
    };

    const props: UploadProps = {
        multiple: true,
        onChange: ({ fileList: newFileList }) => {
            setFileList(newFileList);
            getFileData(newFileList);
        },
        fileList,
    };
    const fileColumns: ColumnType<any>[] = [
        {
            title: 'File Name',
            sorter: ({ name: a }, { name: b }) => a.localeCompare(b),
            render: (record) => (
                <>
                    <DownloadLink record={record} />
                </>
            ),
        },
        {
            title: 'Action',
            key: 'X',
            render: (record) => (
                <>
                    {' '}
                    {!disabled && (
                        <Button type="link" className="remove-file-button" onClick={() => onRemoveFile(record)}>
                            <DeleteOutlined className="remove-icon" />
                        </Button>
                    )}
                </>
            ),
        },
    ];

    return (
        <>
            <div className="upload">
                <Upload disabled={disabled} {...props} fileList={fileList} showUploadList={false}>
                    <NewStyledButton
                        isPrimary={false}
                        baseColor='#0066F5'
                        id='file-upload'
                    >
                        <UploadOutlined />Upload
                    </NewStyledButton>
                </Upload>
                {value?.length > 0 && (
                    <Table
                        showHeader={false}
                        className={approvalsPage ? 'upload-table-summary' : 'upload-table'}
                        columns={fileColumns}
                        dataSource={value}
                        pagination={false}
                    />
                )}
            </div>
            {showInfo && (
                <div className="imp-info" style={{ marginTop: '20px' }}>
                    <ImportantInfo content={<>Attachments should not contain any PHI/PII information. </>}/>
                    <ImportantInfo 
                        content={<>
                            If the subscription is related to a project (development lifecycle), a project plan will be required for approval. <br/>
                            A project plan template can be found
                            <a
                                href='https://uhgazure.sharepoint.com/:x:/r/teams/Kafka2/Shared%20Documents/Data%20Catalog%20Support/Project%20Plan%20Template.xlsx?d=w5d74a1d15ee3487f897860c5726bfb6c&csf=1&web=1&e=m9JUF6'
                                style={{
                                    fontSize: '14px',
                                    lineHeight: '16.1px',
                                    fontWeight: 400,
                                    color: '#0066f5',
                                    display: 'inline-flex',
                                    }}
                                target="_blank"
                                rel="noreferrer"
                            >
                                &nbsp;here.
                            </a>
                        </>} 
                    />
                </div>
            )}
        </>
    );
};
