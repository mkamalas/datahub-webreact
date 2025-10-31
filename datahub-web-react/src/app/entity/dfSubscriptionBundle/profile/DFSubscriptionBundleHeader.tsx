import { FileTextOutlined } from '@ant-design/icons';
import { Image, Typography } from 'antd';
import styled from 'styled-components/macro';
import dataProduct from '../../../../images/dataProduct.svg';
import { DfSubscriptionBundle } from '../../../../types.generated';
import { pluralize } from '../../../shared/textUtil';
import EntityHeaderLoadingSection from '../../shared/containers/profile/header/EntityHeaderLoadingSection';
import { EntityTitle } from '../../shared/containers/profile/header/EntityName';

const TitleWrapper = styled.div`
    display: flex;
    flex-wrap: wrap;
    justify-content: left;
    align-items: center;

    .ant-typography-edit-content {
        padding-top: 7px;
        margin-left: 15px;
    }
`;

const BriefDescription = styled.div`
    color: rgba(0, 0, 0, 1);
    margin-top: 4px;
    margin-bottom: 8px;
    font-family: Graphik UHG;
    font-size: 14px;
`;

const HeaderContainer = styled.div`
    display: block;
    min-width: 500px;
    width: 700px;
    margin-bottom: 4px;
`;

const MainHeaderContent = styled.div`
    flex: 1;
    width: 90%;
    .entityCount {
        margin: 5px 0 -4px 0;
    }
`;

const commonIconStyling: React.CSSProperties = {
    position: 'relative',
    marginRight: '4px',
};

const SubscriptionType = styled(Typography.Title)`
    display: flex;
    align-items: center;
    color: #000000d9 !important;
    font-weight: 500 !important;
    font-family: 'Enterprise Sans VF' !important;
    &&& {
        margin-bottom: 0;
        word-break: break-all;
    }

    .ant-typography-edit {
        font-size: 11px;
        margin-left: 10px;
        line-height: 20px;
    }
`;

const Divider = styled.div`
    display: inline-block;
    padding-left: 8px;
    margin-right: 8px;
    border-right: 1px solid #d9d9d9;
    height: 18px;
    vertical-align: text-top;
`;

export type Props = {
    entityData: DfSubscriptionBundle;
    loading: boolean;
};

export default function DFSubscriptionBundleHeader({ entityData, loading }: Props) {
    const numUniqueProducts: number =
        new Set(
            entityData?.info?.associatedSubscriptions?.map(
                (item) => item?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.urn,
            ),
        )?.size || 0;
    const uniqueId: string = entityData?.info?.uniqueId || '';
    const entityName: string = entityData?.info?.associatedSubscriptions?.[0]?.name || '';

    return (
        <HeaderContainer>
            <div style={{ display: 'flex', justifyContent: 'start', alignItems: 'center' }}>
                <SubscriptionType style={{ border: '0' }}>
                    <FileTextOutlined style={{ fontSize: '15px', color: '#000000', ...commonIconStyling }} />
                    Subscription
                </SubscriptionType>
                <Divider />
                <SubscriptionType style={{ border: '0' }}>
                    <Image
                        src={dataProduct}
                        preview={false}
                        style={{ height: '16px', width: '16px', ...commonIconStyling }}
                    />
                    {numUniqueProducts} {pluralize(numUniqueProducts, 'Data Product')}
                </SubscriptionType>
            </div>
            <MainHeaderContent>
                {(loading && <EntityHeaderLoadingSection />) || (
                    <>
                        <TitleWrapper>
                            <EntityTitle level={3}>{entityName}</EntityTitle>
                        </TitleWrapper>
                        <BriefDescription>{uniqueId}</BriefDescription>
                    </>
                )}
            </MainHeaderContent>
        </HeaderContainer>
    );
}
