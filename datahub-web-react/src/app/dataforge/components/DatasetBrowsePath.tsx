import React from 'react';
import { ExclamationOutlined, LoadingOutlined } from '@ant-design/icons';
import { Breadcrumb, Tooltip } from 'antd';
import { Link } from 'react-router-dom';
import { urlEncodeUrn } from '../../entity/shared/utils';
import { useGetBrowsePathsQuery } from '../../../graphql/browse.generated';
import { EntityType } from '../../../types.generated';
// import { getDatasetNameFromUrn } from './SubscriptionContext';

interface DatasetBrowsePathProps {
    urn: string;
    prefix: string[];
    addonAfter?: React.ReactNode;
}

// TODO: change this to display/search via tags
export const DatasetBrowsePath = ({ urn, prefix, addonAfter }: DatasetBrowsePathProps) => {
    const { loading, data, error } = useGetBrowsePathsQuery({
        variables: {
            input: {
                urn,
                type: EntityType.Dataset,
            },
        },
    });

    const forgePath = data?.browsePaths
        ?.find(({ path }) => {
            if (path.length < prefix.length) {
                return false;
            }

            return prefix.every((v, i) => path[i] === v);
        })
        ?.path.slice(prefix.length);

    return (
        <>
            {loading && (
                <span>
                    {urn} <LoadingOutlined />
                </span>
            )}
            {error && (
                <span>
                    {urn}{' '}
                    <Tooltip color="red" title={`failed fetching browse path: ${error.message}`}>
                        <ExclamationOutlined />
                    </Tooltip>
                </span>
            )}
            {!error && !loading && forgePath && (
                <>
                    <Link to={`/dataset/${urlEncodeUrn(urn)}`} target="_blank">
                        <Breadcrumb className="DataforgeDataset">
                            {forgePath.map((part) => (
                                <Breadcrumb.Item key={part}>{part}</Breadcrumb.Item>
                            ))}
                        </Breadcrumb>
                    </Link>
                    {addonAfter && addonAfter}
                </>
            )}
        </>
    );
};
