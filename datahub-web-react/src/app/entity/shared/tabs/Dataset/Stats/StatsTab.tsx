import React, { useState } from 'react';

import { useBaseEntity } from '@app/entity/shared/EntityContext';
import StatsHeader from '@app/entity/shared/tabs/Dataset/Stats/StatsHeader';
import HistoricalStats from '@app/entity/shared/tabs/Dataset/Stats/historical/HistoricalStats';
import { LOOKBACK_WINDOWS } from '@app/entity/shared/tabs/Dataset/Stats/lookbackWindows';
import ColumnStats from '@app/entity/shared/tabs/Dataset/Stats/snapshot/ColumnStats';
import TableStats from '@app/entity/shared/tabs/Dataset/Stats/snapshot/TableStats';
import { ViewType } from '@app/entity/shared/tabs/Dataset/Stats/viewType';
import { toLocalDateString, toLocalDateTimeString, toLocalTimeString } from '@app/shared/time/timeUtils';

import { GetDatasetQuery, useGetLastMonthUsageAggregationsQuery } from '@graphql/dataset.generated';
import { DatasetProfile, DatasetStatsSummary, Operation, UsageQueryResult } from '@types';
import QueriesPerUserTable from './QueriesPerUserTable';
import { useGetAuthenticatedUser } from '../../../../../useGetAuthenticatedUser';

export default function StatsTab() {
    const baseEntity = useBaseEntity<GetDatasetQuery>();

    const [viewType, setViewType] = useState(ViewType.LATEST);
    const [lookbackWindow, setLookbackWindow] = useState(LOOKBACK_WINDOWS.QUARTER);

    const { data: usageStatsData } = useGetLastMonthUsageAggregationsQuery({
        variables: { urn: baseEntity?.dataset?.urn as string },
        skip: !baseEntity?.dataset?.urn,
    });

    const hasUsageStats = usageStatsData?.dataset?.usageStats !== undefined;
    const hasDatasetProfiles = baseEntity?.dataset?.datasetProfiles !== undefined;
    const hasOperations = baseEntity?.dataset?.operations !== undefined;

    const usageStats = (hasUsageStats && (usageStatsData?.dataset?.usageStats as UsageQueryResult)) || undefined;
    // change:
    const maybeStatsSummary = baseEntity?.dataset?.statsSummary as DatasetStatsSummary;

    const datasetProfiles =
        (hasDatasetProfiles && (baseEntity?.dataset?.datasetProfiles as Array<DatasetProfile>)) || undefined;

    // Used for rendering latest stats.
    const latestProfile = datasetProfiles && datasetProfiles[0]; // This is required for showing latest stats.
    const urn = baseEntity && baseEntity.dataset && baseEntity.dataset?.urn;

    // Used for rendering operation info.
    const operations = (hasOperations && (baseEntity?.dataset?.operations as Array<Operation>)) || undefined;
    const latestOperation = operations && operations[0];
    const lastUpdatedTime = latestOperation && toLocalDateTimeString(latestOperation?.lastUpdatedTimestamp);
    const lastReportedTime = latestOperation && toLocalDateTimeString(latestOperation?.timestampMillis);
    // Okay so if we are disabled, we don't have both or the other. Let's render
    const authenticateduser = useGetAuthenticatedUser();

    // Check if user has privilege to view the queries per user table.
    const isQueriesPerUserTableEnabled = (authenticateduser && authenticateduser?.platformPrivileges?.enableQueriesPerUserTable) || false;

    // const emptyView = <Empty description="TODO: Stats!" image={Empty.PRESENTED_IMAGE_SIMPLE} />;
    // Action buttons.
    // Table Stats.
    // Column Stats

    const reportedAt =
        latestProfile &&
        `Reported on ${toLocalDateString(latestProfile?.timestampMillis)} at ${toLocalTimeString(
            latestProfile?.timestampMillis,
        )}`;

    const statsHeader = (
        <StatsHeader
            viewType={viewType}
            setViewType={setViewType}
            reportedAt={reportedAt || ''}
            lookbackWindow={lookbackWindow}
            setLookbackWindow={setLookbackWindow}
        />
    );

    const latestStats = (
        <>
            <TableStats
                rowCount={latestProfile?.rowCount || undefined}
                columnCount={latestProfile?.columnCount || undefined}
                queryCount={maybeStatsSummary?.queryCountLast30Days || 0}
                users={usageStats?.aggregations?.users || undefined}
                lastUpdatedTime={lastUpdatedTime || undefined}
                lastReportedTime={lastReportedTime || undefined}
            />
            {/* Optum Customization - F1406929 */}
            {isQueriesPerUserTableEnabled &&
                (<QueriesPerUserTable users={usageStats?.aggregations?.users || undefined} />
            )}
            {latestProfile?.fieldProfiles && latestProfile?.fieldProfiles?.length > 0 && (
                <ColumnStats columnStats={(latestProfile && latestProfile.fieldProfiles) || []} />
            )}
        </>
    );

    const historicalStats = <HistoricalStats urn={urn || ''} lookbackWindow={lookbackWindow} />;

    return (
        <>
            {statsHeader}
            {viewType === ViewType.LATEST ? latestStats : historicalStats}
        </>
    );
}
