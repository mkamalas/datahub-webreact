import { Empty } from 'antd';
import styled from 'styled-components/macro';
import { DataForgeAddReportModal } from '../../../../dataforge/components/DataForgeAddReportModal';
import { DataForgeReportList } from '../../../../dataforge/components/DataForgeReportList';
import { useEntityData, useRefetch } from '../../EntityContext';
import { ANTD_GRAY } from '../../constants';

export const LinkListContainer = styled.div`
    margin: 0 32px;
    padding: 30px 0;
    max-width: calc(100% - 10px);
`;

export const AddLinkContainer = styled.div`
    display: flex;
    height: 20px;
    padding: 15px 16px;
    margin-left: 10px;
    color: #0066f5 !important;
    font-family: 'Graphik UHG' !important;
    font-style: normal !important;
    font-weight: 900 !important;
    line-height: 22px;
`;

const DataProfile = () => {
    const refetch = useRefetch();
    const { entityData } = useEntityData();
    const canEdit = entityData?.privileges?.canEditLinks || false;
    const hasReports = (entityData as any)?.businessIntelligenceReports?.reports?.length > 0 || false;
    return (
        <>
            {canEdit && !hasReports && (
                <AddLinkContainer>
                    <DataForgeAddReportModal buttonProps={{ type: 'text' }} refetch={refetch} />
                </AddLinkContainer>
            )}
            <LinkListContainer>
                <DataForgeReportList refetch={refetch} />
            </LinkListContainer>
            {!hasReports && (
                <Empty
                    description="No Reports Found"
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    style={{ color: ANTD_GRAY[7] }}
                />
            )}
        </>
    );
};

export default DataProfile;
