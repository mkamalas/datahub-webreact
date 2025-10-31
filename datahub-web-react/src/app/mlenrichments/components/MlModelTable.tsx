import React, { useState, useEffect } from 'react';
import { Input, Form, Typography } from 'antd';
import { ColumnType } from 'antd/es/table';
import { SearchOutlined } from '@ant-design/icons';
import styled from 'styled-components/macro';
import { EntityType, MlModel } from '../../../types.generated';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';

type MlModelProps = {
    modelName: string;
    modelId: string;
    modelDescription: string;
}
const StyledSearchBar = styled(Input)`
    &&& {
        border: 1px solid #595959;
        height: 34px;
        width: 220px;
        border-radius: 4px;
        float: right;
        margin-top: 16px;
        margin-right: 20px;
    }
    > .ant-input {
        font-size: 14px;
    }
`;
const SearchIcon = styled(SearchOutlined)`
    svg {
        height: 15px;
        width: 15px;
    }
`;

const Header = styled(Typography)`
    color: #000;
    font-family: 'Graphik UHG';
    font-size: 24px;
    font-style: normal;
    font-weight: 700;
    line-height: 32px; /* 133.333% */
`;

const Description = styled(Typography)`
    color: #595959;
    font-family: 'Graphik UHG';
    font-size: 12px;
    font-style: normal;
    font-weight: 400;
    line-height: 20px;
    margin-bottom: 8px;
    border-bottom: 1px solid #e6e6e6;
`;

export const MlModelTable = (): JSX.Element => {
    const [currentPage, setCurrentPage] = useState(0);
    const [pageSize, setPageSize] = useState(10);
    const [searchedText, setSearchedText] = useState('');
    const [tableData, setTableData] = useState([] as MlModelProps[]);
    const { data, loading, error } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.Mlmodel,
                query: `${searchedText ? `${searchedText}` : ''}`,
                start: currentPage * pageSize,
                count: pageSize,
            },
        },
    });
    const getModelId = (arg) => {
        const customProp = arg?.filter(
            (prop) => prop?.key === 'value',
        );
        return customProp && customProp?.length > 0 ? customProp[0].value : '';
    }
    const getModelName = (urn) => {
        return urn.slice(urn.indexOf(',')+1, urn.lastIndexOf(','));
    }
    useEffect(() => {
        const newTableData = [] as MlModelProps[];
        if (data && !loading && !error) {
            data?.search?.searchResults?.forEach((result) => {
                const resultObj = result?.entity as MlModel;
                if(resultObj) {
                    newTableData.push({
                        modelId: getModelId(resultObj?.properties?.customProperties) || '',
                        modelName: getModelName(resultObj?.urn) || '',
                        modelDescription: resultObj?.properties?.description || '',
                    });
                }
            });
            setTableData(newTableData);
        }
    }, [data, error, loading]);
    const columns: ColumnType<any>[] = [
        {
            title: 'Model name',
            dataIndex: 'modelName',
        },
        {
            title: 'Model ID',
            dataIndex: 'modelId',
        },
        {
            title: 'Description',
            dataIndex: 'modelDescription',
        },
    ];

    return (
        <div>
        <div style={{ padding: '20px 20px 0 20px', marginBottom: '8px' }}>
            <Header>Models</Header>
            <Description>ML Models available for you</Description>
        </div>
        <Form layout="vertical">
            <Form.Item>
                <StyledSearchBar
                    placeholder="Search in Models..."
                    type="search"
                    value={searchedText}
                    onChange={(e) => {
                        setSearchedText(e.target.value);
                        setCurrentPage(0);
                    }}
                    prefix={<SearchIcon style={{ color: '#8C8C8C' }} />}
                />
            </Form.Item>
        </Form>
        {(data && !loading && !error) &&
        <StyledTable
            loading={loading}
            columns={columns}
            dataSource={tableData}
            size="large"
            pagination={{
                style: { paddingRight: '20px'},
                showSizeChanger: true,
                size: 'default',
                pageSize,
                current: currentPage + 1,
                total: data?.search?.total || 0,
                onChange: (page) => {
                    setCurrentPage(page - 1);
                },
                onShowSizeChange: (current, size) => {
                    setCurrentPage(0);
                    setPageSize(size);
                },
            }}
        />}
        </div>
    );
};

