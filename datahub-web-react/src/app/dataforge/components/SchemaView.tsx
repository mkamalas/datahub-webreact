import { Empty } from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import { useLocation } from 'react-router';
import { useGetSchemaBlameQuery, useGetSchemaVersionListQuery } from '../../../graphql/schemaBlame.generated';
import SchemaHeader from '../../entity/dataset/profile/schema/components/SchemaHeader';
import SchemaRawView from '../../entity/dataset/profile/schema/components/SchemaRawView';
import { KEY_SCHEMA_PREFIX } from '../../entity/dataset/profile/schema/utils/constants';
import { groupByFieldPath } from '../../entity/dataset/profile/schema/utils/utils';
import { ANTD_GRAY } from '../../entity/shared/constants';
import { SchemaFieldBlame, SemanticVersionStruct } from '../../../types.generated';
import SchemaTable from '../../entity/shared/tabs/Dataset/Schema/SchemaTable';
import useGetSemanticVersionFromUrlParams from '../../entity/shared/tabs/Dataset/Schema/utils/useGetSemanticVersionFromUrlParams';
import { useGetVersionedDatasetQuery } from '../../../graphql/versionedDataset.generated';
import { useEntityRegistry } from '../../useEntityRegistry';
import { filterSchemaRows } from '../../entity/shared/tabs/Dataset/Schema/utils/filterSchemaRows';
import getSchemaFilterFromQueryString from '../../entity/shared/tabs/Dataset/Schema/utils/getSchemaFilterFromQueryString';
import { useGetEntityWithSchema } from '../../entity/shared/tabs/Dataset/Schema/useGetEntitySchema';

const NoSchema = styled(Empty)`
    color: ${ANTD_GRAY[6]};
    padding-top: 60px;
`;

const SchemaTableContainer = styled.div`
    overflow: auto;
    height: 100%;
`;
export const SchemaView = ({ entityData }: { entityData: any }) => {
    const entityRegistry = useEntityRegistry();
    const { entityWithSchema} = useGetEntityWithSchema();
    let schemaMetadata: any = entityWithSchema?.schemaMetadata || undefined;
    let editableSchemaMetadata: any = entityWithSchema?.editableSchemaMetadata || undefined;
    const datasetUrn: string = entityData?.urn || '';
    const usageStats = entityData?.usageStats;
    const [showRaw, setShowRaw] = useState(false);
    const location = useLocation();
    const schemaFilter = getSchemaFilterFromQueryString(location);
    const [filterText, setFilterText] = useState(schemaFilter);
    const hasRawSchema = useMemo(
        () =>
            schemaMetadata?.platformSchema?.__typename === 'TableSchema' &&
            schemaMetadata?.platformSchema?.schema?.length > 0,
        [schemaMetadata],
    );
    const hasKeySchema = useMemo(
        () =>
            (schemaMetadata?.fields?.length || 0) > 0 &&
            schemaMetadata?.fields?.findIndex((field) => field.fieldPath.indexOf(KEY_SCHEMA_PREFIX) > -1) !== -1,
        [schemaMetadata],
    );

    const hasValueSchema = useMemo(
        () =>
            (schemaMetadata?.fields?.length || 0) > 0 &&
            schemaMetadata?.fields?.findIndex((field) => field.fieldPath.indexOf(KEY_SCHEMA_PREFIX) === -1) !== -1,
        [schemaMetadata],
    );

    const [showKeySchema, setShowKeySchema] = useState(false);
    const [showSchemaAuditView, setShowSchemaAuditView] = useState(false);

    const { data: getSchemaVersionListData } = useGetSchemaVersionListQuery({
        skip: !datasetUrn,
        variables: {
            input: {
                datasetUrn,
            },
        },
    });
    const latestVersion: string = getSchemaVersionListData?.getSchemaVersionList?.latestVersion?.semanticVersion || '';

    const versionList: Array<SemanticVersionStruct> =
        getSchemaVersionListData?.getSchemaVersionList?.semanticVersionList || [];
    const version = useGetSemanticVersionFromUrlParams();
    const selectedVersion = version || latestVersion;

    const selectedSemanticVersionStruct = versionList.find(
        (semanticVersion) => semanticVersion.semanticVersion === selectedVersion,
    );
    const selectedVersionStamp: string = selectedSemanticVersionStruct?.versionStamp || '';

    const { data: getSchemaBlameData } = useGetSchemaBlameQuery({
        skip: !datasetUrn,
        variables: {
            input: {
                datasetUrn,
                version: selectedVersion,
            },
        },
    });

    const versionedDatasetData = useGetVersionedDatasetQuery({
        skip: !datasetUrn || !selectedVersionStamp,
        variables: {
            urn: datasetUrn,
            versionStamp: selectedVersionStamp,
        },
    });

    if (selectedVersion !== latestVersion) {
        schemaMetadata = versionedDatasetData?.data?.versionedDataset?.schema || undefined;
        editableSchemaMetadata = versionedDatasetData?.data?.versionedDataset?.editableSchemaMetadata || undefined;
    }

    // if there is no value schema, default the selected schema to Key
    useEffect(() => {
        if (!hasValueSchema && hasKeySchema) {
            setShowKeySchema(true);
        }
    }, [hasValueSchema, hasKeySchema, setShowKeySchema]);
    const { filteredRows, expandedRowsFromFilter } = filterSchemaRows(
        schemaMetadata?.fields,
        editableSchemaMetadata,
        filterText,
        entityRegistry,
    );
    const rows = useMemo(() => {
        return groupByFieldPath(filteredRows, { showKeySchema });
    }, [showKeySchema, filteredRows]);

    const lastUpdated = getSchemaBlameData?.getSchemaBlame?.version?.semanticVersionTimestamp;
    const lastObserved = versionedDatasetData.data?.versionedDataset?.schema?.lastObserved;

    const schemaFieldBlameList: Array<SchemaFieldBlame> =
        (getSchemaBlameData?.getSchemaBlame?.schemaFieldBlameList as Array<SchemaFieldBlame>) || [];

    return (
        <>
            <SchemaHeader
                editMode={false}
                showRaw={showRaw}
                setShowRaw={setShowRaw}
                hasRaw={hasRawSchema}
                hasKeySchema={hasKeySchema}
                showKeySchema={showKeySchema}
                setShowKeySchema={setShowKeySchema}
                selectedVersion={selectedVersion}
                versionList={versionList}
                showSchemaAuditView={showSchemaAuditView}
                setShowSchemaAuditView={setShowSchemaAuditView}
                setFilterText={setFilterText}
                numRows={rows.length}
            />
            <SchemaTableContainer>
                {/* eslint-disable-next-line no-nested-ternary */}
                {showRaw ? (
                    <SchemaRawView
                        schemaDiff={{ current: schemaMetadata }}
                        editMode={false}
                        showKeySchema={showKeySchema}
                    />
                ) : rows && rows.length > 0 ? (
                    <>
                        <SchemaTable
                            schemaMetadata={schemaMetadata}
                            rows={rows}
                            editMode={false}
                            editableSchemaMetadata={editableSchemaMetadata}
                            usageStats={usageStats}
                            schemaFieldBlameList={schemaFieldBlameList}
                            showSchemaAuditView={showSchemaAuditView}
                            expandedRowsFromFilter={expandedRowsFromFilter as any}
                            filterText={filterText as any}
                        />
                    </>
                ) : (
                    <NoSchema />
                )}
            </SchemaTableContainer>
        </>
    );
};
