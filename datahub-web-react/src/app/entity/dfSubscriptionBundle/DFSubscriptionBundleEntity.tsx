import { Image } from "antd";
import subscriptionIcon from "../../../images/subscriptionIcon.svg";
import { DfSubscriptionBundle, EntityType, SearchResult } from '../../../types.generated';
import { Entity, IconStyleType, PreviewType } from '../Entity';
import { getDataForEntityType } from '../shared/containers/profile/utils';
import { GenericEntityProperties } from '../shared/types';
import { DFSubscriptionBundlePreview } from "./preview/DFSubscriptionBundlePreview";
import DFSubscriptionBundleProfile from './profile/DFSubscriptionBundleProfile';

/**
 * Definition of the DataHub Dashboard entity.
 */
export class DFSubscriptionBundleEntity implements Entity<DfSubscriptionBundle> {
    type: EntityType = EntityType.DfSubscriptionBundle;

    icon = (styleType: IconStyleType) => {
        if (styleType === IconStyleType.SVG) {
            return (
                <path d="M832 64H192c-17.7 0-32 14.3-32 32v832c0 17.7 14.3 32 32 32h640c17.7 0 32-14.3 32-32V96c0-17.7-14.3-32-32-32zm-600 72h560v208H232V136zm560 480H232V408h560v208zm0 272H232V680h560v208zM304 240a40 40 0 1080 0 40 40 0 10-80 0zm0 272a40 40 0 1080 0 40 40 0 10-80 0zm0 272a40 40 0 1080 0 40 40 0 10-80 0z" />
            );
        }
        return <Image src={subscriptionIcon} preview={false} style={{ height: '16px', width: '16px' }} />;
    };

    isSearchEnabled = () => true;

    isBrowseEnabled = () => false;

    isLineageEnabled = () => false;

    getEntityName = () => 'Subscription';

    getAutoCompleteFieldName = () => 'title';

    getPathName = () => 'dfSubscriptionBundle';

    getCollectionName = () => 'Subscriptions';

    renderProfile = (urn: string) => <DFSubscriptionBundleProfile urn={urn} />;

    getOverridePropertiesFromEntity = (_dataset?: DfSubscriptionBundle | null): GenericEntityProperties => {
        // if dataset has subTypes filled out, pick the most specific subtype and return it
        // const subTypes = dataset?.subTypes;
        return {
            // externalUrl: dataset?.properties?.externalUrl,
            // entityTypeOverride: subTypes ? capitalizeFirstLetter(subTypes.typeNames?.[0]) : '',
        };
    };

    renderPreview = (_: PreviewType, data: DfSubscriptionBundle) => {
        return (
            <>
                <DFSubscriptionBundlePreview
                    urn={data.urn}
                    name={data.info?.name || ''}
                    uniqueId={data.info?.uniqueId || ''}
                    members={data?.commonProperties?.hcdpIdentity?.members}
                    subscriptionData={data}
                    globalTags={data.commonProperties?.dataUsageRights?.globalTags || undefined}
                    glossaryTerm={data.commonProperties?.dataUsageRights?.info?.askID || undefined}
                />
            </>
        );
    };

    renderSearch = (result: SearchResult) => {
        return this.renderPreview(PreviewType.SEARCH, result.entity as DfSubscriptionBundle);
    };

    displayName = (data: DfSubscriptionBundle) => {
        return data.info?.name || data.urn;
    };

    getGenericEntityProperties = (data: DfSubscriptionBundle) => {
        return getDataForEntityType({
            data,
            entityType: this.type,
            getOverrideProperties: this.getOverridePropertiesFromEntity,
        });
    };

    supportedCapabilities = () => {
        return new Set([]);
    };

    getGraphName(): string {
        return "";
    }
}
