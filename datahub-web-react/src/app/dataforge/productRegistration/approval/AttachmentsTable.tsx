import React from 'react';
import { Table } from 'antd';

export function AttachmentsTable({ attachments }: { attachments: any[] }) {
    // Prepare data for the table
    const dataSource = attachments.map((attachment, index) => ({
        key: `attachment-${index}`,
        column1: `Attachment ${index + 1}`,
        column2: (
            <a href={attachment?.url} target="_blank" rel="noopener noreferrer">
                {attachment?.name || 'Download'}
            </a>
        ),
    }));

    // Define table columns
    const columns = [
        {
            title: <b>Form Question</b>,
            dataIndex: 'column1',
            key: 'column1',
        },
        {
            title: <b>Entered Value</b>,
            dataIndex: 'column2',
            key: 'column2',
        },
    ];

    return (
        <Table
            dataSource={dataSource}
            columns={columns}
            pagination={false}
            bordered
            rowKey="key"
        />
    );
}