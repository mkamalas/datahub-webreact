import { Input, Form, Tooltip, Typography } from 'antd';
import React, { useState } from 'react';
import { ColumnType } from 'antd/es/table';
import { QuestionCircleOutlined } from '@ant-design/icons';
import styled from 'styled-components/macro';
import moment from 'moment';
import SearchMagIcon from '../../../images/SearchMagIcon.svg';
import { getExecutionRequestStatusIcon, getExecutionRequestStatusDisplayColor } from '../../ingest/source/utils';
import './CSVUploadManageIngestionPage.less';
import { useGetUploadFilesRecordsQuery } from '../../../graphql/ingestion.generated';
import { EntityType, FilterOperator, SearchSortInput, SortOrder } from '../../../types.generated';
import { useUserContext } from '../../context/useUserContext';
import { UploadedFileStatus } from '../shared';
import { DownloadLink } from '../dataUsageRights/DownloadLink';
import 'moment-timezone';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';

const StatusContainer = styled.div`
    display: flex;
    justify-content: left;
    align-items: center;
`;

const StatusText = styled(Typography.Text)`
    margin-left: 8px;
`;

const StyledColumnHeaderName = styled.span`
    font-size: 14px;
    display: flex;
    align-content: center;
`;

const StyledInput = styled(Input)`
    width: 371px;
    border: 1px solid rgb(90, 129, 175);
    margin: 10px 0px;
    padding: 6.5px 11px;
    font-size: 16px;
`;

const StyledForm = styled(Form)`
    text-align: right;
`;

interface CSVUploadManageIngestionSearchListProps {
    search?: string;
    currentPage: number;
    setCurrentPage: (number) => void;
    currentFilter?: { status: string[] };
    setCurrentFilter?: (filter: { status: string[] }) => void;
}

const DEFAULT_PAGE_SIZE = 10;
const statusArray = Object.values(UploadedFileStatus);
const filterStatusArray: any = [];
for (let itr = 0; itr < statusArray.length; itr++) {
    filterStatusArray[itr] = { text: statusArray[itr], value: statusArray[itr] };
}

function replaceSpecialCharactersWithAsterisk(inputString) {
    const regrex = /[ \[\](){}'"\\/]/g;
    // Use a regular expression with a callback function to replace consecutive special characters with a single asterisk
    return inputString.replace(regrex, (match, offset, original) => {
        // Check if the current match is preceded by another special character
        if (offset > 0 && original[offset - 1].match(regrex)) {
            return ''; // Remove the current match because it follows another special character
        } 
            return '*'; // Replace the current match with a single asterisk
        
    });
}

const ColumnHeaderWithTooltip = ({ type }) => {

    const abbreviatedTimeZone = moment.tz(moment.tz.guess()).format('z')
    const toolTips = {
        startTime: {
            title: `Start Time(in ${  abbreviatedTimeZone  })`,
            description: 'The time when the file was uploaded',
        },
        endTime: {
            title: `End Time(in ${  abbreviatedTimeZone  })`,
            description: 'The time when the uploaded file processing was completed',
        },
        total: {
            title: 'Total',
            description: 'Total number of rows in the uploaded file',
        },
        success: {
            title: 'Success',
            description: 'Number of rows successfully processed',
        },
        partialSuccess: {
            title: 'Partial Success',
            description: 'Number of rows processed partially with errors ',
        },
        failed: {
            title: 'Failed',
            description: 'Number of rows with errors',
        },
    };

    return (
        <StyledColumnHeaderName>
            {toolTips[type].title}{' '}
            <Tooltip title={toolTips[type].description}>
                <QuestionCircleOutlined style={{ paddingLeft: '5px' }} />
            </Tooltip>
        </StyledColumnHeaderName>
    );
};

const CSVUploadManageIngestionSearchList = ({
    search,
    currentPage,
    setCurrentPage,
    currentFilter,
    setCurrentFilter,
}: CSVUploadManageIngestionSearchListProps) => {
    const loggedUser = useUserContext();

    const errorFileName = {
        Dataset: 'business_metadata_upload_error.csv',
        Field: 'business_metadata_upload_error.csv',
        Lineage: 'lineage_enrichment_error.csv',
        Join: 'join_enrichment_error.csv',
    };

    const sortOrder: SearchSortInput = {
        sortCriterion: {
            field: 'requestTimeMs',
            sortOrder: SortOrder.Descending,
        },
    };

    // serializedValue is a json string which contains the structured report in ExecutionRequestResult Aspect
    const orFilters = [
        {
            and: [
                // Filter to get only the records uploaded by the logged in user
                // Report generated would contain the logged in user's msid
                {
                    field: 'owners',
                    condition: FilterOperator.Equal,
                    values: [loggedUser?.urn || ''],
                },
            ],
        },
    ];

    // Filter to get only the records with the selected status
    if (currentFilter) {
        if (currentFilter?.status?.length > 0) {
            orFilters[0]?.and?.push({
                field: 'executionResultStatus',
                condition: FilterOperator.Equal,
                values: currentFilter?.status?.map((status) => status),
            });
        }
    }

    const dateFormatter = (date: number) => {
        if(!date) return '-';
        const timezone = moment.tz.guess();
        const format = 'MM/DD/YYYY HH:mm:ss';
        return moment(new Date(date), format).tz(timezone).format(format);
    };

    const tableColumns: ColumnType<any>[] = [
        {
            title: 'File Name',
            dataIndex: 'name',
            width :50,
            ellipsis: true,
            render: (fileName, _record: any) => (
                <>
                    <DownloadLink record={_record} key={_record.urn} isEnrichment downloadType="file" />
                </>
            ),
        },
        {
            title: 'Type',
            dataIndex: 'enrichmentType',
            width: 30,
            render: (enrichmentType) => enrichmentType,
        },
        {
            title: 'Status',
            dataIndex: 'status',
            filtered: false,
            filters: filterStatusArray,
            width: 30,
            render: (text, _record: any) => {
                const Icon = getExecutionRequestStatusIcon(text);
                const color = getExecutionRequestStatusDisplayColor(text);
                return (
                    <StatusContainer>
                        {Icon && <Icon style={{ color }} />}
                        <StatusText>{text || 'Pending...'}</StatusText>
                    </StatusContainer>
                );
            },
        },
        {
            title: <ColumnHeaderWithTooltip type="startTime" />,
            dataIndex: 'starttime',
            width :40,
            render: (starttime) => dateFormatter(starttime),
        },
        {
            title: <ColumnHeaderWithTooltip type="endTime" />,
            dataIndex: 'endtime',
            width :40,
            render: (endtime) =>
                endtime ? dateFormatter(new Date(`${endtime.replace(' (now)', '').replace(' ', 'T')  }Z`).getTime()) : '-',
        },
        {
            title: <ColumnHeaderWithTooltip type="total" />,
            dataIndex: 'total',
            width: 25,
            render: (total) => total,
        },
        {
            title: <ColumnHeaderWithTooltip type="success" />,
            dataIndex: 'success',
            width : 25,
            render: (success) => success,
        },
        {
            title: <ColumnHeaderWithTooltip type="partialSuccess" />,
            dataIndex: 'partialSuccess',
            width : 35,
            render: (partialSuccess) => partialSuccess,
        },
        {
            title: <ColumnHeaderWithTooltip type="failed" />,
            dataIndex: 'failed',
            width : 25,
            render: (failed) => failed,
        },
        {
            title: 'Download Errors',
            dataIndex: 'actions',
            width: 30,
            render: (actions, _record: any) => {
                return (
                    <>
                        {_record.status === 'SUCCESS' || _record.status === 'RUNNING' ? null : (
                            <DownloadLink record={_record} key={_record.urn} isEnrichment downloadType="errors" />
                        )}
                    </>
                );
            },
        },
    ];

    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

    // Filter added in query to get only the records for datahub enrichment and fileName[implementing search functionality]
    // Recipe generated would have csv_file_location will be in format gcp-bucket/datahub-enrichment/executionUrn/fileName
    const { data: executionRequestData } = useGetUploadFilesRecordsQuery({
        variables: {
            input: {
                types: [EntityType.ExecutionRequest],
                query: `/q args: recipe=*csv_file_location*datahub-enrichment*${
                    search ? `${replaceSpecialCharactersWithAsterisk(search)}` : ''
                }*.csv*`,
                start: currentPage * pageSize,
                count: pageSize,
                sortInput: sortOrder,
                orFilters,
            },
        },
    });

    // function to get the status of the execution request
    const getStatus = (executionResult, structuredReport) => {
        // list of status values
        const validStatus = ['WARNING', 'FAILURE', 'RUNNING'];
        if (executionResult) {
            if (executionResult.status && validStatus.includes(executionResult.status)) {
                return executionResult.status;
            } if (executionResult.status === 'SUCCESS') {
                if ((structuredReport ? structuredReport?.source?.report?.num_total_rows : 0) ===
                    (structuredReport ? structuredReport?.source?.report?.num_success : 0)) {
                    return 'SUCCESS';
                } 
                    return 'WARNING';
                
            }
        }
        return '';
    }

    const tableData = executionRequestData?.searchAcrossEntities?.searchResults?.map((source) => {
        const executionResult = source?.entity.result;
        let structuredReport;
        try {
            if (
                executionResult &&
                executionResult.structuredReport &&
                executionResult.structuredReport.serializedValue
            ) {
                structuredReport = JSON.parse(executionResult.structuredReport.serializedValue);
            }
        } catch {
            structuredReport = null;
        }
        const enrichmentType = structuredReport?.source?.report?.enrichment_type;
        const recipeFile = JSON.parse(source?.entity.input.arguments.filter(item => item.key === 'recipe')[0].value);
        const nameSplit = recipeFile.source.config.csv_file_location.split('/');
        const executionUrn = (nameSplit && nameSplit.length > 1) ? nameSplit[nameSplit.length - 2] : '';
        const fileName = (nameSplit && nameSplit.length > 0) ? nameSplit[nameSplit.length - 1] : '';
        const status = getStatus(executionResult, structuredReport);
        return {
            id: executionUrn,
            name: fileName,
            errorFileName: enrichmentType ? errorFileName[enrichmentType] : '',
            enrichmentType: enrichmentType || '-',
            status,
            starttime: source?.entity.input.requestedAt,
            endtime: structuredReport ? structuredReport?.sink?.report?.current_time : '-',
            total: structuredReport ? structuredReport?.source?.report?.num_total_rows : '-',
            success: structuredReport ? structuredReport?.source?.report?.num_success : '-',
            partialSuccess: structuredReport ? structuredReport?.source?.report?.num_partial_success : '-',
            failed: structuredReport ? structuredReport?.source?.report?.num_validation_failed : '-',
            actions: 'Download',
            link: true,
            type: 'text/csv',
        };
    });


    const handleTableChange = (pagination, filters, sorter) => {
        setCurrentFilter?.(filters);
    };

    return (
        <StyledTable
            columns={tableColumns}
            dataSource={tableData}
            onChange={handleTableChange}
            size="large"
            pagination={{
                pageSize,
                current: currentPage + 1,
                total: executionRequestData?.searchAcrossEntities?.total || 0,
                onChange: (page) => {
                    setCurrentPage(page - 1);
                },
                showSizeChanger: true,
                onShowSizeChange: (current, size) => {
                    setCurrentPage(0);
                    setPageSize(size);
                },
            }}
        />
    );
};

export const CSVUploadManageIngestionPage = (): JSX.Element => {
    const [currentPage, setCurrentPage] = useState(0);
    const [currentSearch, setCurrentSearch] = useState<string | undefined>();
    const [currentFilter, setCurrentFilter] = useState<{ status: string[] } | undefined>();

    return (
        <div className="uploaded-files-wrapper">
            <div className="uploaded-file-header-container">
                <div className="uploaded-file-header">Uploaded Files</div>
                <div className="uploaded-file-desc">Your business metadata uploaded files with detailed errors.</div>
            </div>
            <div className="table-container">
                <StyledForm layout="vertical">
                    <StyledInput
                        prefix={<img src={SearchMagIcon} alt="filter" />}
                        type="search"
                        value={currentSearch}
                        allowClear
                        placeholder="Search by File Name..."
                        onChange={(ev) => {
                            setCurrentSearch(ev.target.value);
                            setCurrentPage(0);
                        }}
                    />
                </StyledForm>

                <CSVUploadManageIngestionSearchList
                    currentPage={currentPage}
                    setCurrentPage={setCurrentPage}
                    currentFilter={currentFilter}
                    setCurrentFilter={setCurrentFilter}
                    search={currentSearch}
                />
            </div>
        </div>
    );
};
